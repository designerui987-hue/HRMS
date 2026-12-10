import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-response";
import { getSession, revokeCurrentSession } from "@/modules/auth/session";
import { writeAuditLog } from "@/modules/audit/logger";

export async function POST() {
  try {
    const session = await getSession();
    if (session) {
      await writeAuditLog({
        tenantId: session.tenantId,
        actorId: session.userId,
        action: "AUTH_LOGOUT",
        entityType: "Session",
        entityId: session.sessionId,
      });
    }
    await revokeCurrentSession();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}
