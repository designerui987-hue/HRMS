import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { cancelLeaveRequestForSession } from "@/modules/leave/service";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requirePermission(PERMISSIONS.LEAVE_APPLY);
    const { id } = await context.params;
    const updated = await cancelLeaveRequestForSession(session, id);
    if (!updated) {
      return NextResponse.json({ error: "Leave request not found" }, { status: 404 });
    }
    return NextResponse.json({ request: updated });
  } catch (err) {
    return apiError(err);
  }
}
