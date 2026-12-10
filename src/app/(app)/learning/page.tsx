import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { ModulePlaceholder } from "@/components/layout/module-page";

export default async function LearningPage() {
  await requirePermission(PERMISSIONS.LEARNING_READ);
  return (
    <ModulePlaceholder
      title="Learning & Development"
      description="Course catalogue, skills matrix, and certifications."
      phase="Phase 4"
      capabilities={["Course assignments","Learning paths","Skills matrix","Certification tracking"]}
    />
  );
}
