import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { getPayrollRunDetailForSession } from "@/modules/payroll/service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requirePermission(PERMISSIONS.PAYROLL_READ);
    const { id } = await context.params;
    const run = await getPayrollRunDetailForSession(session, id);
    if (!run) {
      return NextResponse.json({ error: "Payroll run not found" }, { status: 404 });
    }
    return NextResponse.json({ run });
  } catch (err) {
    return apiError(err);
  }
}
