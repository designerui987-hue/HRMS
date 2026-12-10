import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { approveRegularizationForSession } from "@/modules/attendance/service";

const approveSchema = z.object({
  decision: z.enum(["APPROVE", "REJECT"]),
  notes: z.string().max(200).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requirePermission(PERMISSIONS.ATTENDANCE_APPROVE);
    const { id } = await context.params;
    const body = approveSchema.parse(await req.json());
    const updated = await approveRegularizationForSession(
      session,
      id,
      body.decision,
      body.notes
    );
    if (!updated) {
      return NextResponse.json({ error: "Attendance record not found" }, { status: 404 });
    }
    return NextResponse.json({ record: updated });
  } catch (err) {
    return apiError(err);
  }
}
