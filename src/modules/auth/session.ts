import { createHash, randomBytes } from "crypto";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import type { PermissionCode } from "@/modules/rbac/permissions";

export const SESSION_COOKIE_NAME = "hrms_session";
const SESSION_TTL_DAYS = 7;

export interface AuthenticatedSession {
  sessionId: string;
  userId: string;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  activeLegalEntityId: string | null;
  email: string;
  name: string;
  isPlatformUser: boolean;
  mfaEnabled: boolean;
  employeeId: string | null;
  roles: string[];
  permissions: PermissionCode[];
}

function hashToken(rawToken: string): string {
  const secret = process.env.SESSION_SECRET ?? "dev-fallback-secret";
  return createHash("sha256").update(`${rawToken}:${secret}`).digest("hex");
}

export async function createSession(params: {
  userId: string;
  tenantId: string;
  activeLegalEntityId?: string | null;
  userAgent?: string | null;
  ipAddress?: string | null;
}): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await db.session.create({
    data: {
      userId: params.userId,
      tenantId: params.tenantId,
      activeLegalEntityId: params.activeLegalEntityId ?? null,
      tokenHash,
      expiresAt,
      userAgent: params.userAgent ?? null,
      ipAddress: params.ipAddress ?? null,
    },
  });

  await db.user.update({
    where: { id: params.userId },
    data: { lastLoginAt: new Date() },
  });

  return { rawToken, expiresAt };
}

export async function setSessionCookie(rawToken: string, expiresAt: Date): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSessionFromToken(
  rawToken: string | undefined | null
): Promise<AuthenticatedSession | null> {
  if (!rawToken) return null;
  const tokenHash = hashToken(rawToken);

  const session = await db.session.findUnique({
    where: { tokenHash },
    include: {
      tenant: { select: { id: true, name: true, slug: true, status: true } },
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          isActive: true,
          isPlatformUser: true,
          mfaEnabled: true,
          employee: { select: { id: true, legalEntityId: true } },
          userRoles: {
            include: {
              role: {
                include: {
                  rolePermissions: {
                    include: { permission: { select: { code: true } } },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!session || session.expiresAt < new Date()) {
    return null;
  }

  if (!session.user.isActive || session.tenant.status !== "ACTIVE") {
    return null;
  }

  const roles = session.user.userRoles.map((ur) => ur.role.code);
  const permissionSet = new Set<PermissionCode>();
  for (const ur of session.user.userRoles) {
    for (const rp of ur.role.rolePermissions) {
      permissionSet.add(rp.permission.code as PermissionCode);
    }
  }

  return {
    sessionId: session.id,
    userId: session.user.id,
    tenantId: session.tenantId,
    tenantName: session.tenant.name,
    tenantSlug: session.tenant.slug,
    activeLegalEntityId:
      session.activeLegalEntityId ?? session.user.employee?.legalEntityId ?? null,
    email: session.user.email,
    name: session.user.name,
    isPlatformUser: session.user.isPlatformUser,
    mfaEnabled: session.user.mfaEnabled,
    employeeId: session.user.employee?.id ?? null,
    roles,
    permissions: Array.from(permissionSet),
  };
}

export async function getSession(): Promise<AuthenticatedSession | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return getSessionFromToken(rawToken);
}

export async function revokeCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const tokenHash = hashToken(rawToken);
    await db.session.deleteMany({ where: { tokenHash } });
  }
  await clearSessionCookie();
}
