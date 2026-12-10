import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { decideLeaveRequestForSession } from "@/modules/leave/service";

const decideSchema = z.object({
  decision: z.enum(["APPROVED", "REJECTED"]),
  decisionNote: z.string().max(250).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requirePermission(PERMISSIONS.LEAVE_APPROVE);
    const { id } = await context.params;
    const body = decideSchema.parse(await req.json());
    const updated = await decideLeaveRequestForSession(
      session,
      id,
      body.decision,
      body.decisionNote
    );
    if (!updated) {
      return NextResponse.json({ error: "Leave request not found" }, { status: 404 });
    }
    return NextResponse.json({ request: updated });
  } catch (err) {
    if (err instanceof Error && err.message.includes("already")) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return apiError(err);
  }
}
