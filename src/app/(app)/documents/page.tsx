import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { ModulePlaceholder } from "@/components/layout/module-page";

export default async function DocumentsPage() {
  await requirePermission(PERMISSIONS.DOCUMENTS_READ);
  return (
    <ModulePlaceholder
      title="Documents"
      description="Secure employee documents, templates, and expiry tracking."
      phase="Phase 5"
      capabilities={["Restricted vaults","Offer & letter templates","Version history","Audit trail"]}
    />
  );
}
