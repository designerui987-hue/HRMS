import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { ModulePlaceholder } from "@/components/layout/module-page";

export default async function HelpdeskPage() {
  await requirePermission(PERMISSIONS.HELPDESK_READ);
  return (
    <ModulePlaceholder
      title="HR Service Desk"
      description="Employee HR cases, SLA tracking, and knowledge base."
      phase="Phase 5"
      capabilities={["Ticket intake","SLA escalation","HR assignment","Policy knowledge base"]}
    />
  );
}
