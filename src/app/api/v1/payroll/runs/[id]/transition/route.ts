import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { transitionPayrollRunForSession } from "@/modules/payroll/service";

const transitionSchema = z.object({
  action: z.enum(["LOCK", "DISBURSE"]),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const body = transitionSchema.parse(await req.json());
    const requiredPerm =
      body.action === "DISBURSE"
        ? PERMISSIONS.PAYROLL_DISBURSE
        : PERMISSIONS.PAYROLL_APPROVE;
    const session = await requirePermission(requiredPerm);
    const { id } = await context.params;
    const run = await transitionPayrollRunForSession(session, id, body.action);
    if (!run) {
      return NextResponse.json({ error: "Payroll run not found" }, { status: 404 });
    }
    return NextResponse.json({ run });
  } catch (err) {
    if (err instanceof Error && err.message.includes("Only ")) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return apiError(err);
  }
}
