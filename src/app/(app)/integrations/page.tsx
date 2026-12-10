import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { ModulePlaceholder } from "@/components/layout/module-page";

export default async function IntegrationsPage() {
  await requirePermission(PERMISSIONS.INTEGRATIONS_MANAGE);
  return (
    <ModulePlaceholder
      title="Integrations"
      description="Biometric devices, SSO, accounting, and webhook connectors."
      phase="Phase 6"
      capabilities={["Biometric webhooks","SAML/OIDC SSO","Bank & accounting exports","API keys"]}
    />
  );
}
