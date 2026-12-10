import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { ModulePlaceholder } from "@/components/layout/module-page";

export default async function EngagementPage() {
  await requirePermission(PERMISSIONS.ENGAGEMENT_READ);
  return (
    <ModulePlaceholder
      title="Employee Engagement"
      description="Surveys, peer recognition, announcements, and events."
      phase="Phase 5"
      capabilities={["Pulse surveys","Peer recognition","Company announcements","Engagement analytics"]}
    />
  );
}
