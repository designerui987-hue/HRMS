import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/modules/auth/password";
import type { AuthenticatedSession } from "@/modules/auth/session";
import { listEmployeesForSession } from "@/modules/employees/service";
import {
  AuthorizationError,
  assertMakerChecker,
  assertTenantScope,
  hasPermission,
} from "@/modules/rbac/guard";
import { applySensitiveMasking, maskBankAccount, maskPan } from "@/modules/rbac/masking";
import { PERMISSIONS } from "@/modules/rbac/permissions";

describe("Authentication & Password Security", () => {
  it("hashes and verifies passwords in constant time", () => {
    const hash = hashPassword("VetanOS@2026");
    expect(hash).toContain(":");
    expect(verifyPassword("VetanOS@2026", hash)).toBe(true);
    expect(verifyPassword("WrongPassword", hash)).toBe(false);
  });
});

describe("RBAC, Masking & Maker-Checker Controls", () => {
  it("masks PAN and bank account numbers when caller lacks sensitive permission", () => {
    expect(maskPan("BKIPS4129R")).toBe("BK••••9R");
    expect(maskBankAccount("50100341298741")).toBe("••••••8741");

    const masked = applySensitiveMasking(
      {
        panNumber: "BKIPS4129R",
        aadhaarLast4: "8832",
        uanNumber: "101482910482",
        bankName: "HDFC Bank",
        bankAccountNo: "50100341298741",
        ifscCode: "HDFC0000075",
        annualCtcInr: 2100000,
      },
      false
    );

    expect(masked.isSensitiveMasked).toBe(true);
    expect(masked.panNumber).toBe("BK••••9R");
    expect(masked.aadhaarLast4).toBe("XXXX-XXXX-8832");
    expect(masked.annualCtcInr).toBe(0);
  });

  it("enforces cross-tenant isolation for non-super-admin roles", () => {
    const tenantAdminSession = {
      tenantId: "tenant-1",
      roles: ["TENANT_ADMIN"],
      permissions: [PERMISSIONS.EMPLOYEES_READ],
    };

    expect(() => assertTenantScope(tenantAdminSession, "tenant-1")).not.toThrow();
    expect(() => assertTenantScope(tenantAdminSession, "tenant-2")).toThrow(
      AuthorizationError
    );

    const superAdminSession = {
      tenantId: "tenant-1",
      roles: ["PLATFORM_SUPER_ADMIN"],
      permissions: [],
    };
    expect(() => assertTenantScope(superAdminSession, "tenant-2")).not.toThrow();
    expect(hasPermission(superAdminSession, PERMISSIONS.PAYROLL_APPROVE)).toBe(true);
  });

  it("blocks maker-checker self-approval", () => {
    expect(() => assertMakerChecker("user-1", "user-1")).toThrow(AuthorizationError);
    expect(() => assertMakerChecker("user-1", "user-2")).not.toThrow();
  });
});

describe("Database Multi-Tenant Isolation", () => {
  it("scopes employee directory queries strictly to the caller tenant", async () => {
    const meridian = await db.tenant.findUnique({ where: { slug: "meridian-cloud" } });
    const apex = await db.tenant.findUnique({ where: { slug: "apex-fintech" } });
    expect(meridian).not.toBeNull();
    expect(apex).not.toBeNull();

    const meridianSession: AuthenticatedSession = {
      sessionId: "test-s1",
      userId: "test-u1",
      tenantId: meridian!.id,
      tenantName: meridian!.name,
      tenantSlug: meridian!.slug,
      activeLegalEntityId: null,
      email: "hr@meridiancloud.in",
      name: "Ananya Deshmukh",
      isPlatformUser: false,
      mfaEnabled: false,
      employeeId: null,
      roles: ["HR_ADMIN"],
      permissions: [PERMISSIONS.EMPLOYEES_READ],
    };

    const apexSession: AuthenticatedSession = {
      ...meridianSession,
      tenantId: apex!.id,
      tenantName: apex!.name,
      tenantSlug: apex!.slug,
      email: "hr@apexfintech.in",
    };

    const meridianEmployees = await listEmployeesForSession(meridianSession);
    const apexEmployees = await listEmployeesForSession(apexSession);

    expect(meridianEmployees.length).toBeGreaterThanOrEqual(8);
    expect(apexEmployees.length).toBe(1);
    expect(apexEmployees[0]?.workEmail).toBe("hr@apexfintech.in");
    expect(meridianEmployees.some((e) => e.workEmail === "hr@apexfintech.in")).toBe(
      false
    );
  });
});
