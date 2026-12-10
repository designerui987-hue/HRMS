import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import type { AuthenticatedSession } from "@/modules/auth/session";
import {
  approvePayrollRunForSession,
  calculateMonthlyPayslip,
  createPayrollRunForSession,
  transitionPayrollRunForSession,
} from "@/modules/payroll/service";
import { AuthorizationError } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";

async function makeUserSession(
  email: string,
  permissions: string[]
): Promise<AuthenticatedSession> {
  const user = await db.user.findUniqueOrThrow({
    where: { email },
    include: { tenant: true, employee: true },
  });
  return {
    sessionId: "payroll-test",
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
    roles: ["PAYROLL_ADMIN"],
    permissions: permissions as AuthenticatedSession["permissions"],
  };
}

describe("Priority 4 — India-First Payroll", () => {
  it("calculates monthly earnings and demo statutory deductions deterministically", () => {
    const calc = calculateMonthlyPayslip({
      annualCtcInr: 2400000,
      basicPct: 50,
      hraPct: 40,
      pfApplicable: true,
      ptApplicable: true,
    });
    expect(calc.grossInr).toBe(200000);
    expect(calc.basicInr).toBe(100000);
    expect(calc.hraInr).toBe(40000);
    expect(calc.specialInr).toBe(60000);
    expect(calc.pfEmployee).toBe(1800);
    expect(calc.ptInr).toBe(200);
    expect(calc.tdsInr).toBe(10000);
    expect(calc.netPayInr).toBe(188000);
  });

  it("executes payroll run, enforces maker-checker, and transitions through lock & disburse", async () => {
    const payrollAdmin = await makeUserSession("payroll@meridiancloud.in", [
      PERMISSIONS.PAYROLL_READ,
      PERMISSIONS.PAYROLL_RUN,
    ]);
    const reviewer = await makeUserSession("reviewer@meridiancloud.in", [
      PERMISSIONS.PAYROLL_READ,
      PERMISSIONS.PAYROLL_APPROVE,
      PERMISSIONS.PAYROLL_DISBURSE,
    ]);
    const apexHr = await makeUserSession("hr@apexfintech.in", [
      PERMISSIONS.PAYROLL_READ,
      PERMISSIONS.PAYROLL_APPROVE,
    ]);

    const leBlr = await db.legalEntity.findUniqueOrThrow({
      where: { tenantId_code: { tenantId: payrollAdmin.tenantId, code: "MCS-BLR" } },
    });
    const period = await db.payrollPeriod.upsert({
      where: {
        tenantId_year_month: {
          tenantId: payrollAdmin.tenantId,
          year: 2027,
          month: 1,
        },
      },
      update: {},
      create: {
        tenantId: payrollAdmin.tenantId,
        label: "Jan 2027 (Test)",
        year: 2027,
        month: 1,
        startDate: new Date("2027-01-01T00:00:00.000Z"),
        endDate: new Date("2027-01-31T00:00:00.000Z"),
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

    expect(run.status).toBe("PENDING_APPROVAL");
    expect(run.employeeCount).toBeGreaterThanOrEqual(7);
    expect(run.totalNetInr).toBeGreaterThan(0);

    // Maker cannot approve their own payroll run
    await expect(
      approvePayrollRunForSession(payrollAdmin, run.id, "APPROVED")
    ).rejects.toThrow(AuthorizationError);

    // Cross-tenant reviewer cannot access or approve
    const crossTenant = await approvePayrollRunForSession(
      apexHr,
      run.id,
      "APPROVED"
    );
    expect(crossTenant).toBeNull();

    // Checker approves -> Lock -> Disburse
    const approved = await approvePayrollRunForSession(
      reviewer,
      run.id,
      "APPROVED"
    );
    expect(approved?.status).toBe("APPROVED");

    const locked = await transitionPayrollRunForSession(reviewer, run.id, "LOCK");
    expect(locked?.status).toBe("LOCKED");

    const paid = await transitionPayrollRunForSession(reviewer, run.id, "DISBURSE");
    expect(paid?.status).toBe("PAID");

    // Cleanup test run & its payslips
    await db.payrollRun.delete({ where: { id: run.id } });
  });
});
