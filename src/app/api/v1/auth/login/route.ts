import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { apiError } from "@/lib/api-response";
import { checkRateLimit } from "@/lib/rate-limit";
import { verifyPassword } from "@/modules/auth/password";
import { createSession, setSessionCookie } from "@/modules/auth/session";
import { writeAuditLog } from "@/modules/audit/logger";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = loginSchema.parse(await req.json());
    const email = body.email.trim().toLowerCase();
    const ip = req.headers.get("x-forwarded-for") ?? "127.0.0.1";

    const rl = checkRateLimit(`login:${ip}:${email}`, 10, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please try again shortly." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const user = await db.user.findUnique({
      where: { email },
      include: {
        tenant: { select: { id: true, name: true, slug: true, status: true } },
        employee: { select: { id: true, legalEntityId: true } },
        userRoles: { include: { role: { select: { code: true, name: true } } } },
      },
    });

    if (!user || !verifyPassword(body.password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    if (!user.isActive || user.tenant.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Account or organization is inactive" },
        { status: 403 }
      );
    }

    const { rawToken, expiresAt } = await createSession({
      userId: user.id,
      tenantId: user.tenantId,
      activeLegalEntityId: user.employee?.legalEntityId ?? null,
      userAgent: req.headers.get("user-agent"),
      ipAddress: req.headers.get("x-forwarded-for") ?? "127.0.0.1",
    });

    await setSessionCookie(rawToken, expiresAt);

    await writeAuditLog({
      tenantId: user.tenantId,
      actorId: user.id,
      action: "AUTH_LOGIN",
      entityType: "Session",
      metadata: { email: user.email, roles: user.userRoles.map((r) => r.role.code) },
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        tenantName: user.tenant.name,
        roles: user.userRoles.map((r) => r.role.code),
      },
    });
  } catch (err) {
    return apiError(err);
  }
}
