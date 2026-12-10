import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { ModulePlaceholder } from "@/components/layout/module-page";

export default async function AdminPage() {
  await requirePermission(PERMISSIONS.ADMIN_ROLES);
  return (
    <ModulePlaceholder
      title="Administration"
      description="Custom roles, permission groups, legal entities, and audit settings."
      phase="Phase 6"
      capabilities={["RBAC role editor","Legal entity config","Retention policies","Audit log viewer"]}
    />
  );
}
