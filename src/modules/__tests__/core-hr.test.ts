import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import type { AuthenticatedSession } from "@/modules/auth/session";
import {
  getEmployeeProfileForSession,
  getOrgChartForSession,
  transitionEmployeeLifecycle,
  updateEmployeeForSession,
} from "@/modules/employees/service";
import { PERMISSIONS } from "@/modules/rbac/permissions";

async function makeSession(slug: string, permissions: string[]): Promise<AuthenticatedSession> {
  const tenant = await db.tenant.findUniqueOrThrow({ where: { slug } });
  const user = await db.user.findFirstOrThrow({ where: { tenantId: tenant.id } });
  return {
    sessionId: "core-hr-test",
    userId: user.id,
    tenantId: tenant.id,
    tenantName: tenant.name,
    tenantSlug: tenant.slug,
    activeLegalEntityId: null,
    email: user.email,
    name: user.name,
    isPlatformUser: false,
    mfaEnabled: false,
    employeeId: null,
    roles: ["HR_ADMIN"],
    permissions: permissions as AuthenticatedSession["permissions"],
  };
}

describe("Phase 2 — Core HR Profiles, Lifecycle & Org Chart", () => {
  it("masks sensitive fields on single employee profile without read_sensitive and blocks cross-tenant lookup", async () => {
    const meridianSession = await makeSession("meridian-cloud", [
      PERMISSIONS.EMPLOYEES_READ,
    ]);
    const apexSession = await makeSession("apex-fintech", [
      PERMISSIONS.EMPLOYEES_READ,
      PERMISSIONS.EMPLOYEES_READ_SENSITIVE,
    ]);

    const priya = await db.employee.findFirstOrThrow({
      where: { tenantId: meridianSession.tenantId, employeeCode: "MCS-0021" },
    });

    const profile = await getEmployeeProfileForSession(meridianSession, priya.id);
    expect(profile).not.toBeNull();
    expect(profile?.isSensitiveMasked).toBe(true);
    expect(profile?.annualCtcInr).toBe(0);
    expect(profile?.panNumber).toContain("••••");

    // Cross-tenant lookup must return null
    const crossTenant = await getEmployeeProfileForSession(apexSession, priya.id);
    expect(crossTenant).toBeNull();
  });

  it("rejects self-reporting manager updates", async () => {
    const session = await makeSession("meridian-cloud", [
      PERMISSIONS.EMPLOYEES_READ,
      PERMISSIONS.EMPLOYEES_WRITE,
    ]);
    const priya = await db.employee.findFirstOrThrow({
      where: { tenantId: session.tenantId, employeeCode: "MCS-0021" },
    });

    await expect(
      updateEmployeeForSession(session, priya.id, { managerId: priya.id })
    ).rejects.toThrow("cannot report to themselves");
  });

  it("records a lifecycle transition and appends an EmploymentRecord", async () => {
    const session = await makeSession("meridian-cloud", [
      PERMISSIONS.EMPLOYEES_READ,
      PERMISSIONS.EMPLOYEES_WRITE,
      PERMISSIONS.EMPLOYEES_READ_SENSITIVE,
    ]);

    const sneha = await db.employee.findFirstOrThrow({
      where: { tenantId: session.tenantId, employeeCode: "MDL-0008" },
    });

    const originalStatus = sneha.status;
    const result = await transitionEmployeeLifecycle(session, sneha.id, {
      eventType: "CONFIRMATION",
      effectiveDate: new Date("2026-12-10T00:00:00.000Z"),
      designation: sneha.designation,
      notes: "Probation review completed",
    });

    expect(result).not.toBeNull();
    expect(result?.employee.status).toBe("ACTIVE");
    expect(result?.record.eventType).toBe("CONFIRMATION");

    // Restore original status & remove test record so seed stays clean
    await db.employmentRecord.delete({ where: { id: result!.record.id } });
    await db.employee.update({
      where: { id: sneha.id },
      data: { status: originalStatus },
    });
  });

  it("builds a tenant-scoped organization chart tree", async () => {
    const session = await makeSession("meridian-cloud", [PERMISSIONS.ORG_READ]);
    const roots = await getOrgChartForSession(session);
    expect(roots.length).toBeGreaterThanOrEqual(1);

    const flattenCodes = (nodes: typeof roots): string[] =>
      nodes.flatMap((n) => [n.employeeCode, ...flattenCodes(n.children)]);

    const codes = flattenCodes(roots);
    expect(codes).toContain("MCS-0010"); // Arjun Menon
    expect(codes).toContain("MCS-0021"); // Priya Sharma
    expect(codes).not.toContain("APEX-0001"); // Tenant 2 isolated
  });
});
