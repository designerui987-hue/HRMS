import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { checkOutForSession } from "@/modules/attendance/service";

export async function POST() {
  try {
    const session = await requirePermission(PERMISSIONS.ATTENDANCE_WRITE);
    const record = await checkOutForSession(session);
    return NextResponse.json({ record });
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes("Cannot check out") || err.message.includes("Already checked out"))
    ) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return apiError(err);
  }
}
