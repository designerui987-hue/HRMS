import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { ModulePlaceholder } from "@/components/layout/module-page";

export default async function AssetsPage() {
  await requirePermission(PERMISSIONS.ASSETS_READ);
  return (
    <ModulePlaceholder
      title="Assets"
      description="IT & workplace asset inventory, assignment, and returns."
      phase="Phase 5"
      capabilities={["Asset register","Employee assignment","Maintenance logs","Offboarding returns"]}
    />
  );
}
