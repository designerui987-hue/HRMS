import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { ModulePlaceholder } from "@/components/layout/module-page";

export default async function PayrollPage() {
  await requirePermission(PERMISSIONS.PAYROLL_READ);
  return (
    <ModulePlaceholder
      title="Payroll & Finance"
      description="Configurable India-first payroll engine with maker-checker controls."
      phase="Phase 3"
      capabilities={["Salary structures","Versioned PF/ESI/PT/TDS rules","Maker-checker approval","Payslips & bank disbursement"]}
    />
  );
}
