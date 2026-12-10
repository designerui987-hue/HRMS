import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import type { AuthenticatedSession } from "@/modules/auth/session";
import {
  approveRegularizationForSession,
  checkInForSession,
  checkOutForSession,
  submitRegularizationForSession,
  toIstDateOnly,
} from "@/modules/attendance/service";
import { PERMISSIONS } from "@/modules/rbac/permissions";

async function makeEmployeeSession(email: string): Promise<AuthenticatedSession> {
  const user = await db.user.findUniqueOrThrow({
    where: { email },
    include: { tenant: true, employee: true },
  });
  return {
    sessionId: "att-test",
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
    permissions: [
      PERMISSIONS.ATTENDANCE_READ,
      PERMISSIONS.ATTENDANCE_WRITE,
      PERMISSIONS.ATTENDANCE_APPROVE,
    ],
  };
}

describe("Priority 2 — Time & Attendance", () => {
  it("supports check-in, duplicate guard, and check-out work duration", async () => {
    const priya = await makeEmployeeSession("employee@meridiancloud.in");
    const today = toIstDateOnly();

    // Clean any existing today record for deterministic test
    await db.attendanceRecord.deleteMany({
      where: { employeeId: priya.employeeId!, date: today },
    });

    const checkedIn = await checkInForSession(priya, "WEB");
    expect(checkedIn.checkInAt).not.toBeNull();
    expect(checkedIn.status).toBe("PRESENT");

    await expect(checkInForSession(priya, "WEB")).rejects.toThrow(
      "Already checked in"
    );

    const checkedOut = await checkOutForSession(priya);
    expect(checkedOut.checkOutAt).not.toBeNull();
    expect(checkedOut.workMinutes).toBeGreaterThanOrEqual(1);

    await db.attendanceRecord.delete({ where: { id: checkedOut.id } });
  });

  it("submits and approves regularization while enforcing tenant isolation and self-approval block", async () => {
    const priya = await makeEmployeeSession("employee@meridiancloud.in");
    const manager = await makeEmployeeSession("manager@meridiancloud.in");
    const apexHr = await makeEmployeeSession("hr@apexfintech.in");
    const testDate = "2026-12-08";

    await db.attendanceRecord.deleteMany({
      where: {
        employeeId: priya.employeeId!,
        date: new Date(`${testDate}T00:00:00.000Z`),
      },
    });

    const submitted = await submitRegularizationForSession(priya, {
      date: testDate,
      checkInTime: "09:30",
      checkOutTime: "18:45",
      notes: "Client deployment support",
    });

    expect(submitted.status).toBe("REGULARIZATION_PENDING");
    expect(submitted.workMinutes).toBe(555);
    expect(submitted.overtimeMins).toBe(15);

    // Self-approval must be blocked
    await expect(
      approveRegularizationForSession(priya, submitted.id, "APPROVE")
    ).rejects.toThrow("own attendance regularization");

    // Cross-tenant approver must receive null
    const crossTenant = await approveRegularizationForSession(
      apexHr,
      submitted.id,
      "APPROVE"
    );
    expect(crossTenant).toBeNull();

    const approved = await approveRegularizationForSession(
      manager,
      submitted.id,
      "APPROVE",
      "Verified"
    );
    expect(approved?.status).toBe("REGULARIZED");

    await db.attendanceRecord.delete({ where: { id: submitted.id } });
  });
});
