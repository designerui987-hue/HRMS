import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { getOrgChartForSession } from "@/modules/employees/service";
import { OrgChartClient } from "@/components/people/org-chart-client";

export default async function OrgChartPage() {
  const session = await requirePermission(PERMISSIONS.ORG_READ);
  const roots = await getOrgChartForSession(session);
  return <OrgChartClient roots={roots} />;
}
