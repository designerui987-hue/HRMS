import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { approvePayrollRunForSession } from "@/modules/payroll/service";

const approveSchema = z.object({
  decision: z.enum(["APPROVED", "REJECTED"]),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requirePermission(PERMISSIONS.PAYROLL_APPROVE);
    const { id } = await context.params;
    const body = approveSchema.parse(await req.json());
    const run = await approvePayrollRunForSession(session, id, body.decision);
    if (!run) {
      return NextResponse.json({ error: "Payroll run not found" }, { status: 404 });
    }
    return NextResponse.json({ run });
  } catch (err) {
    if (err instanceof Error && err.message.includes("cannot be reviewed")) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return apiError(err);
  }
}
