import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { ModulePlaceholder } from "@/components/layout/module-page";

export default async function ReportsPage() {
  await requirePermission(PERMISSIONS.REPORTS_READ);
  return (
    <ModulePlaceholder
      title="Reports & Analytics"
      description="Headcount, turnover, attendance, leave, and payroll cost analytics."
      phase="Phase 6"
      capabilities={["Standard HR reports","Payroll cost analytics","Custom report builder","CSV/PDF export"]}
    />
  );
}
