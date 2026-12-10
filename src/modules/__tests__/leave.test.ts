import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import type { AuthenticatedSession } from "@/modules/auth/session";
import {
  applyLeaveForSession,
  cancelLeaveRequestForSession,
  decideLeaveRequestForSession,
} from "@/modules/leave/service";
import { AuthorizationError } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";

async function makeSessionForEmail(
  email: string,
  permissions: string[]
): Promise<AuthenticatedSession> {
  const user = await db.user.findUniqueOrThrow({
    where: { email },
    include: { tenant: true, employee: true },
  });
  return {
    sessionId: "leave-test",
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
    roles: ["EMPLOYEE"],
    permissions: permissions as AuthenticatedSession["permissions"],
  };
}

describe("Priority 3 — Leave Management", () => {
  it("reserves pending balance on apply, prevents self-approval, and updates used balance on manager approval", async () => {
    const priya = await makeSessionForEmail("employee@meridiancloud.in", [
      PERMISSIONS.LEAVE_READ,
      PERMISSIONS.LEAVE_APPLY,
      PERMISSIONS.LEAVE_APPROVE,
    ]);
    const manager = await makeSessionForEmail("manager@meridiancloud.in", [
      PERMISSIONS.LEAVE_READ,
      PERMISSIONS.LEAVE_APPROVE,
    ]);
    const apexHr = await makeSessionForEmail("hr@apexfintech.in", [
      PERMISSIONS.LEAVE_READ,
      PERMISSIONS.LEAVE_APPROVE,
    ]);

    const slType = await db.leaveType.findUniqueOrThrow({
      where: { tenantId_code: { tenantId: priya.tenantId, code: "SL" } },
    });

    const beforeBal = await db.leaveBalance.findUniqueOrThrow({
      where: {
        employeeId_leaveTypeId_year: {
          employeeId: priya.employeeId!,
          leaveTypeId: slType.id,
          year: 2026,
        },
      },
    });

    const req = await applyLeaveForSession(priya, {
      leaveTypeId: slType.id,
      startDate: new Date("2026-12-28T00:00:00.000Z"),
      endDate: new Date("2026-12-28T00:00:00.000Z"),
      days: 1,
      reason: "Medical checkup",
    });

    const midBal = await db.leaveBalance.findUniqueOrThrow({
      where: { id: beforeBal.id },
    });
    expect(midBal.pending).toBe(beforeBal.pending + 1);

    // Self-approval must be blocked
    await expect(
      decideLeaveRequestForSession(priya, req.id, "APPROVED")
    ).rejects.toThrow(AuthorizationError);

    // Cross-tenant approval must return null
    const crossTenant = await decideLeaveRequestForSession(
      apexHr,
      req.id,
      "APPROVED"
    );
    expect(crossTenant).toBeNull();

    // Manager approves
    const approved = await decideLeaveRequestForSession(
      manager,
      req.id,
      "APPROVED",
      "Approved"
    );
    expect(approved?.status).toBe("APPROVED");

    const afterBal = await db.leaveBalance.findUniqueOrThrow({
      where: { id: beforeBal.id },
    });
    expect(afterBal.pending).toBe(beforeBal.pending);
    expect(afterBal.used).toBe(beforeBal.used + 1);

    // Cleanup test request and restore balance
    await db.leaveRequest.delete({ where: { id: req.id } });
    await db.leaveBalance.update({
      where: { id: beforeBal.id },
      data: { used: beforeBal.used, pending: beforeBal.pending },
    });
  });

  it("releases pending balance when employee cancels a pending request", async () => {
    const priya = await makeSessionForEmail("employee@meridiancloud.in", [
      PERMISSIONS.LEAVE_READ,
      PERMISSIONS.LEAVE_APPLY,
    ]);
    const slType = await db.leaveType.findUniqueOrThrow({
      where: { tenantId_code: { tenantId: priya.tenantId, code: "SL" } },
    });
    const beforeBal = await db.leaveBalance.findUniqueOrThrow({
      where: {
        employeeId_leaveTypeId_year: {
          employeeId: priya.employeeId!,
          leaveTypeId: slType.id,
          year: 2026,
        },
      },
    });

    const req = await applyLeaveForSession(priya, {
      leaveTypeId: slType.id,
      startDate: new Date("2026-12-30T00:00:00.000Z"),
      endDate: new Date("2026-12-30T00:00:00.000Z"),
      days: 1,
      reason: "Cancel test",
    });

    const cancelled = await cancelLeaveRequestForSession(priya, req.id);
    expect(cancelled?.status).toBe("CANCELLED");

    const afterBal = await db.leaveBalance.findUniqueOrThrow({
      where: { id: beforeBal.id },
    });
    expect(afterBal.pending).toBe(beforeBal.pending);

    await db.leaveRequest.delete({ where: { id: req.id } });
  });
});
