import { getSession, type AuthenticatedSession } from "@/modules/auth/session";
import type { PermissionCode } from "@/modules/rbac/permissions";

export class AuthorizationError extends Error {
  readonly status: number;

  constructor(message: string, status: 401 | 403 = 403) {
    super(message);
    this.name = "AuthorizationError";
    this.status = status;
  }
}

export function hasPermission(
  session: Pick<AuthenticatedSession, "permissions" | "roles">,
  permission: PermissionCode
): boolean {
  if (session.roles.includes("PLATFORM_SUPER_ADMIN")) {
    return true;
  }
  return session.permissions.includes(permission);
}

export async function requireSession(): Promise<AuthenticatedSession> {
  const session = await getSession();
  if (!session) {
    throw new AuthorizationError("Authentication required", 401);
  }
  return session;
}

export async function requirePermission(
  permission: PermissionCode
): Promise<AuthenticatedSession> {
  const session = await requireSession();
  if (!hasPermission(session, permission)) {
    throw new AuthorizationError(`Missing required permission: ${permission}`, 403);
  }
  return session;
}

/**
 * Enforces tenant isolation: never trust a client-supplied tenantId unless
 * the caller is an explicit Platform Super Admin operating on the platform console.
 */
export function assertTenantScope(
  session: Pick<AuthenticatedSession, "tenantId" | "roles">,
  resourceTenantId: string
): void {
  if (session.roles.includes("PLATFORM_SUPER_ADMIN")) {
    return;
  }
  if (resourceTenantId !== session.tenantId) {
    throw new AuthorizationError("Cross-tenant access denied", 403);
  }
}

/**
 * Maker-checker enforcement: prevents an approver from approving their own created run/request.
 */
export function assertMakerChecker(createdById: string, approverUserId: string): void {
  if (createdById === approverUserId) {
    throw new AuthorizationError(
      "Maker-checker violation: creator cannot approve their own submission",
      403
    );
  }
}
