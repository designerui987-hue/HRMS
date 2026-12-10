import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { checkInForSession } from "@/modules/attendance/service";

export async function POST(req: NextRequest) {
  try {
    const session = await requirePermission(PERMISSIONS.ATTENDANCE_WRITE);
    const body = (await req.json().catch(() => ({}))) as { source?: "WEB" | "PWA" };
    const record = await checkInForSession(session, body.source ?? "WEB");
    return NextResponse.json({ record }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message.includes("Already checked in")) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return apiError(err);
  }
}
