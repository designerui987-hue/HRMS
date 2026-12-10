import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { ModulePlaceholder } from "@/components/layout/module-page";

export default async function LeavePage() {
  await requirePermission(PERMISSIONS.LEAVE_READ);
  return (
    <ModulePlaceholder
      title="Leave Management"
      description="Regional leave policies, accruals, holiday calendars, and approvals."
      phase="Phase 3"
      capabilities={["Leave application & cancellation","Manager approvals","India state holiday calendars","Carry-forward & encashment"]}
    />
  );
}
