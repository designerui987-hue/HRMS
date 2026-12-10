import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/api-response";
import { writeAuditLog } from "@/modules/audit/logger";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { getPayrollRunDetailForSession } from "@/modules/payroll/service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requirePermission(PERMISSIONS.PAYROLL_DISBURSE);
    const { id } = await context.params;
    const run = await getPayrollRunDetailForSession(session, id);
    if (!run) {
      return NextResponse.json({ error: "Payroll run not found" }, { status: 404 });
    }

    const header = [
      "EmployeeCode",
      "EmployeeName",
      "BankName",
      "AccountNumber",
      "IFSC",
      "NetPayINR",
      "Period",
    ].join(",");

    const lines = run.payslips.map((p) =>
      [
        p.employee.employeeCode,
        `"${p.employee.firstName} ${p.employee.lastName}"`,
        `"${p.employee.bankName ?? ""}"`,
        `"${p.employee.bankAccountNo ?? ""}"`,
        p.employee.ifscCode ?? "",
        p.netPayInr,
        `"${run.period.label}"`,
      ].join(",")
    );

    await writeAuditLog({
      tenantId: session.tenantId,
      actorId: session.userId,
      action: "PAYROLL_BANK_EXPORT",
      entityType: "PayrollRun",
      entityId: run.id,
      metadata: { payslipCount: run.payslips.length },
    });

    const csv = [header, ...lines].join("\n");
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="vetanos-bank-export-${run.period.label.replace(/\s+/g, "-")}.csv"`,
      },
    });
  } catch (err) {
    return apiError(err);
  }
}
