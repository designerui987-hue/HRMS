import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { ModulePlaceholder } from "@/components/layout/module-page";

export default async function RecruitmentPage() {
  await requirePermission(PERMISSIONS.RECRUITMENT_READ);
  return (
    <ModulePlaceholder
      title="Recruitment & ATS"
      description="Job requisitions, candidate pipeline, interviews, and offers."
      phase="Phase 4"
      capabilities={["Requisition approvals","Candidate stages","Interview feedback","Offer generation"]}
    />
  );
}
