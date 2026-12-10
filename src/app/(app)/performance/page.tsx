import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { ModulePlaceholder } from "@/components/layout/module-page";

export default async function PerformancePage() {
  await requirePermission(PERMISSIONS.PERFORMANCE_READ);
  return (
    <ModulePlaceholder
      title="Performance Management"
      description="OKRs, review cycles, self & manager assessments, and calibration."
      phase="Phase 4"
      capabilities={["Goal setting & OKRs","Review cycles","360 feedback","Calibration"]}
    />
  );
}
