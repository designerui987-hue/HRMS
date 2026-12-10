import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { getLeaveOverviewForSession } from "@/modules/leave/service";

export async function GET() {
  try {
    const session = await requirePermission(PERMISSIONS.LEAVE_READ);
    const overview = await getLeaveOverviewForSession(session);
    return NextResponse.json(overview);
  } catch (err) {
    return apiError(err);
  }
}
