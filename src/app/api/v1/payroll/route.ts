import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { getPayrollOverviewForSession } from "@/modules/payroll/service";

export async function GET() {
  try {
    const session = await requirePermission(PERMISSIONS.PAYROLL_READ);
    const overview = await getPayrollOverviewForSession(session);
    return NextResponse.json(overview);
  } catch (err) {
    return apiError(err);
  }
}
