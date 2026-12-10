import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { ModulePlaceholder } from "@/components/layout/module-page";

export default async function WorkflowsPage() {
  await requirePermission(PERMISSIONS.WORKFLOWS_READ);
  return (
    <ModulePlaceholder
      title="Workflow Automation"
      description="No-code trigger, condition, approval, and notification builder."
      phase="Phase 5"
      capabilities={["Visual rule builder","Multi-step approvals","Escalations","Execution history"]}
    />
  );
}
