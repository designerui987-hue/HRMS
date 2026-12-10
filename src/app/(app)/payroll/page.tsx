import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { getPayrollOverviewForSession } from "@/modules/payroll/service";
import { PayrollClient } from "@/components/payroll/payroll-client";

export default async function PayrollPage() {
  const session = await requirePermission(PERMISSIONS.PAYROLL_READ);
  const overview = await getPayrollOverviewForSession(session);

  return (
    <PayrollClient
      currentUserId={session.userId}
      runs={overview.runs.map((r) => ({
        id: r.id,
        status: r.status,
        totalGrossInr: r.totalGrossInr,
        totalDedInr: r.totalDedInr,
        totalNetInr: r.totalNetInr,
        employeeCount: r.employeeCount,
        createdById: r.createdById,
        period: { id: r.period.id, label: r.period.label },
        legalEntity: r.legalEntity,
      }))}
      periods={overview.periods.map((p) => ({
        id: p.id,
        label: p.label,
        status: p.status,
      }))}
      structures={overview.structures.map((s) => ({
        id: s.id,
        name: s.name,
        code: s.code,
        basicPct: s.basicPct,
        hraPct: s.hraPct,
        pfApplicable: s.pfApplicable,
        esiApplicable: s.esiApplicable,
        ptApplicable: s.ptApplicable,
        effectiveFrom: s.effectiveFrom.toISOString(),
        version: s.version,
        isDemoDefaults: s.isDemoDefaults,
      }))}
      legalEntities={overview.legalEntities}
      myPayslips={overview.myPayslips.map((p) => ({
        id: p.id,
        basicInr: p.basicInr,
        hraInr: p.hraInr,
        specialInr: p.specialInr,
        grossInr: p.grossInr,
        pfEmployee: p.pfEmployee,
        ptInr: p.ptInr,
        tdsInr: p.tdsInr,
        netPayInr: p.netPayInr,
        isDemoCalc: p.isDemoCalc,
        periodLabel: p.payrollRun.period.label,
        legalEntityName: p.payrollRun.legalEntity.name,
      }))}
      canRun={overview.canRun}
      canApprove={overview.canApprove}
      canDisburse={overview.canDisburse}
      isPayrollStaff={overview.isPayrollStaff}
    />
  );
}
