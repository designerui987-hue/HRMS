import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { ModulePlaceholder } from "@/components/layout/module-page";

export default async function OnboardingPage() {
  await requirePermission(PERMISSIONS.ONBOARDING_READ);
  return (
    <ModulePlaceholder
      title="Onboarding"
      description="Pre-joining checklists, document collection, and IT provisioning."
      phase="Phase 4"
      capabilities={["Pre-joining workflows","Document verification","IT asset requests","Orientation tracking"]}
    />
  );
}
