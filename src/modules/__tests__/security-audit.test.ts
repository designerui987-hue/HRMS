import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import type { AuthenticatedSession } from "@/modules/auth/session";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  getEmployeeProfileForSession,
  listEmployeesForSession,
} from "@/modules/employees/service";
import {
  applyLeaveForSession,
  decideLeaveRequestForSession,
} from "@/modules/leave/service";
import {
  approvePayrollRunForSession,
  createPayrollRunForSession,
  getPayrollRunDetailForSession,
  transitionPayrollRunForSession,
} from "@/modules/payroll/service";
import { AuthorizationError } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";

async function sessionFor(
  email: string,
  roles: string[],
  permissions: string[]
): Promise<AuthenticatedSession> {
  const user = await db.user.findUniqueOrThrow({
    where: { email },
    include: { tenant: true, employee: true },
  });
  return {
    sessionId: `sec-${email}`,
    userId: user.id,
    tenantId: user.tenantId,
    tenantName: user.tenant.name,
    tenantSlug: user.tenant.slug,
    activeLegalEntityId: user.employee?.legalEntityId ?? null,
    email: user.email,
    name: user.name,
    isPlatformUser: false,
    mfaEnabled: false,
    employeeId: user.employee?.id ?? null,
    roles,
    permissions: permissions as AuthenticatedSession["permissions"],
  };
}

describe("Post-Phase-3 Security & Edge-Case Audit Suite", () => {
  it("blocks unauthorized payroll run inspection and masks bank accounts without PAYROLL_DISBURSE", async () => {
    const employeeSession = await sessionFor(
      "employee@meridiancloud.in",
      ["EMPLOYEE"],
      [PERMISSIONS.PAYROLL_READ]
    );
    const payrollAdminSession = await sessionFor(
      "payroll@meridiancloud.in",
      ["PAYROLL_ADMIN"],
      [PERMISSIONS.PAYROLL_READ, PERMISSIONS.PAYROLL_RUN]
    );
    const financeSession = await sessionFor(
      "reviewer@meridiancloud.in",
      ["FINANCE"],
      [PERMISSIONS.PAYROLL_READ, PERMISSIONS.PAYROLL_DISBURSE]
    );

    const leBlr = await db.legalEntity.findUniqueOrThrow({
      where: {
        tenantId_code: {
          tenantId: payrollAdminSession.tenantId,
          code: "MCS-BLR",
        },
      },
    });
    const period = await db.payrollPeriod.upsert({
      where: {
        tenantId_year_month: {
          tenantId: payrollAdminSession.tenantId,
          year: 2027,
          month: 2,
        },
      },
      update: {},
      create: {
        tenantId: payrollAdminSession.tenantId,
        label: "Feb 2027 (Test)",
        year: 2027,
        month: 2,
        startDate: new Date("2027-02-01T00:00:00.000Z"),
        endDate: new Date("2027-02-28T00:00:00.000Z"),
        status: "OPEN",
      },
    });
    const structure = await db.salaryStructure.findFirstOrThrow({
      where: { tenantId: payrollAdminSession.tenantId },
    });

    const run = await createPayrollRunForSession(payrollAdminSession, {
      legalEntityId: leBlr.id,
      periodId: period.id,
      structureId: structure.id,
    });

    // Employee with only PAYROLL_READ must be blocked from org-wide run detail
    await expect(
      getPayrollRunDetailForSession(employeeSession, run.id)
    ).rejects.toThrow(AuthorizationError);

    // Payroll Admin without PAYROLL_DISBURSE/READ_SENSITIVE sees masked bank accounts
    const adminDetail = await getPayrollRunDetailForSession(
      payrollAdminSession,
      run.id
    );
    expect(adminDetail?.payslips[0]?.employee.bankAccountNo).toContain("••••••");

    // Finance with PAYROLL_DISBURSE sees unmasked bank accounts
    const financeDetail = await getPayrollRunDetailForSession(
      financeSession,
      run.id
    );
    expect(financeDetail?.payslips[0]?.employee.bankAccountNo).not.toContain(
      "••••••"
    );

    await db.payrollRun.delete({ where: { id: run.id } });
  });

  it("prevents cross-tenant payroll access, invalid lock/disburse transitions, and duplicate approvals", async () => {
    const payrollAdmin = await sessionFor(
      "payroll@meridiancloud.in",
      ["PAYROLL_ADMIN"],
      [PERMISSIONS.PAYROLL_READ, PERMISSIONS.PAYROLL_RUN]
    );
    const reviewer = await sessionFor(
      "reviewer@meridiancloud.in",
      ["PAYROLL_REVIEWER"],
      [
        PERMISSIONS.PAYROLL_READ,
        PERMISSIONS.PAYROLL_APPROVE,
        PERMISSIONS.PAYROLL_DISBURSE,
      ]
    );
    const apexHr = await sessionFor(
      "hr@apexfintech.in",
      ["HR_ADMIN"],
      [PERMISSIONS.PAYROLL_READ, PERMISSIONS.PAYROLL_APPROVE]
    );

    const leBlr = await db.legalEntity.findUniqueOrThrow({
      where: {
        tenantId_code: { tenantId: payrollAdmin.tenantId, code: "MCS-BLR" },
      },
    });
    const period = await db.payrollPeriod.upsert({
      where: {
        tenantId_year_month: {
          tenantId: payrollAdmin.tenantId,
          year: 2027,
          month: 3,
        },
      },
      update: {},
      create: {
        tenantId: payrollAdmin.tenantId,
        label: "Mar 2027 (Test)",
        year: 2027,
        month: 3,
        startDate: new Date("2027-03-01T00:00:00.000Z"),
        endDate: new Date("2027-03-31T00:00:00.000Z"),
        status: "OPEN",
      },
    });
    const structure = await db.salaryStructure.findFirstOrThrow({
      where: { tenantId: payrollAdmin.tenantId },
    });

    const run = await createPayrollRunForSession(payrollAdmin, {
      legalEntityId: leBlr.id,
      periodId: period.id,
      structureId: structure.id,
    });

    // Cross-tenant detail & approve return null
    expect(await getPayrollRunDetailForSession(apexHr, run.id)).toBeNull();
    expect(
      await approvePayrollRunForSession(apexHr, run.id, "APPROVED")
    ).toBeNull();

    // Cannot lock before approval
    await expect(
      transitionPayrollRunForSession(reviewer, run.id, "LOCK")
    ).rejects.toThrow("Only APPROVED");

    // Approve once
    await approvePayrollRunForSession(reviewer, run.id, "APPROVED");

    // Duplicate approval fails
    await expect(
      approvePayrollRunForSession(reviewer, run.id, "APPROVED")
    ).rejects.toThrow("cannot be reviewed");

    // Cannot disburse before lock
    await expect(
      transitionPayrollRunForSession(reviewer, run.id, "DISBURSE")
    ).rejects.toThrow("Only LOCKED");

    await db.payrollRun.delete({ where: { id: run.id } });
  });

  it("prevents leave balance underflow under concurrent requests and blocks duplicate leave approvals", async () => {
    const priya = await sessionFor(
      "employee@meridiancloud.in",
      ["EMPLOYEE"],
      [PERMISSIONS.LEAVE_READ, PERMISSIONS.LEAVE_APPLY]
    );
    const manager = await sessionFor(
      "manager@meridiancloud.in",
      ["MANAGER"],
      [PERMISSIONS.LEAVE_READ, PERMISSIONS.LEAVE_APPROVE]
    );

    const slType = await db.leaveType.findUniqueOrThrow({
      where: { tenantId_code: { tenantId: priya.tenantId, code: "SL" } },
    });
    const bal = await db.leaveBalance.findUniqueOrThrow({
      where: {
        employeeId_leaveTypeId_year: {
          employeeId: priya.employeeId!,
          leaveTypeId: slType.id,
          year: 2026,
        },
      },
    });

    const available = bal.allocated - bal.used - bal.pending;
    // Submit two concurrent requests that each ask for > half of remaining balance
    const halfPlus = Math.ceil(available / 2) + 1;

    const results = await Promise.allSettled([
      applyLeaveForSession(priya, {
        leaveTypeId: slType.id,
        startDate: new Date("2026-12-24T00:00:00.000Z"),
        endDate: new Date("2026-12-24T00:00:00.000Z"),
        days: halfPlus,
        reason: "Concurrent test 1",
      }),
      applyLeaveForSession(priya, {
        leaveTypeId: slType.id,
        startDate: new Date("2026-12-25T00:00:00.000Z"),
        endDate: new Date("2026-12-25T00:00:00.000Z"),
        days: halfPlus,
        reason: "Concurrent test 2",
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    expect(fulfilled.length).toBe(1);

    const createdId = (
      fulfilled[0] as PromiseFulfilledResult<{ id: string }>
    ).value.id;

    // Duplicate approval check
    await decideLeaveRequestForSession(manager, createdId, "APPROVED");
    await expect(
      decideLeaveRequestForSession(manager, createdId, "APPROVED")
    ).rejects.toThrow("already APPROVED");

    // Cleanup
    await db.leaveRequest.delete({ where: { id: createdId } });
    await db.leaveBalance.update({
      where: { id: bal.id },
      data: { used: bal.used, pending: bal.pending },
    });
  });

  it("masks sensitive employee fields and blocks cross-tenant employee access", async () => {
    const employeeSession = await sessionFor(
      "employee@meridiancloud.in",
      ["EMPLOYEE"],
      [PERMISSIONS.EMPLOYEES_READ]
    );
    const apexSession = await sessionFor(
      "hr@apexfintech.in",
      ["HR_ADMIN"],
      [PERMISSIONS.EMPLOYEES_READ, PERMISSIONS.EMPLOYEES_READ_SENSITIVE]
    );

    const list = await listEmployeesForSession(employeeSession);
    expect(list.length).toBeGreaterThan(0);
    expect(list[0]?.isSensitiveMasked).toBe(true);
    expect(list[0]?.annualCtcInr).toBe(0);

    const targetId = list[0]!.id;
    expect(await getEmployeeProfileForSession(apexSession, targetId)).toBeNull();
  });

  it("enforces login rate limiting", () => {
    const key = `test-rl-${Date.now()}`;
    for (let i = 0; i < 10; i++) {
      expect(checkRateLimit(key, 10, 60_000).allowed).toBe(true);
    }
    const blocked = checkRateLimit(key, 10, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThanOrEqual(1);
  });
});
