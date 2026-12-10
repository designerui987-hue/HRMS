import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { ModulePlaceholder } from "@/components/layout/module-page";

export default async function ExpensesPage() {
  await requirePermission(PERMISSIONS.EXPENSES_READ);
  return (
    <ModulePlaceholder
      title="Expenses"
      description="Expense claims, policy validation, and reimbursement tracking."
      phase="Phase 5"
      capabilities={["Receipt upload","Policy limits","Approval workflows","Finance export"]}
    />
  );
}
