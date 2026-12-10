import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { getAttendanceOverviewForSession } from "@/modules/attendance/service";

export async function GET(req: NextRequest) {
  try {
    const session = await requirePermission(PERMISSIONS.ATTENDANCE_READ);
    const dateParam = req.nextUrl.searchParams.get("date") ?? undefined;
    const overview = await getAttendanceOverviewForSession(session, dateParam);
    return NextResponse.json(overview);
  } catch (err) {
    return apiError(err);
  }
}
