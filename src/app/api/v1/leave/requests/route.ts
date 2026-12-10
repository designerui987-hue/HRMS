import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { applyLeaveForSession } from "@/modules/leave/service";

const applyLeaveSchema = z.object({
  leaveTypeId: z.string().min(1),
  startDate: z.string().transform((v) => new Date(`${v}T00:00:00.000Z`)),
  endDate: z.string().transform((v) => new Date(`${v}T00:00:00.000Z`)),
  days: z.number().positive().max(60),
  reason: z.string().min(3).max(300),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requirePermission(PERMISSIONS.LEAVE_APPLY);
    const body = applyLeaveSchema.parse(await req.json());
    const request = await applyLeaveForSession(session, body);
    return NextResponse.json({ request }, { status: 201 });
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes("Insufficient") ||
        err.message.includes("End date") ||
        err.message.includes("No leave balance"))
    ) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return apiError(err);
  }
}
