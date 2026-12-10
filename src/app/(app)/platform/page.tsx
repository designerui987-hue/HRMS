import { db } from "@/lib/db";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function PlatformConsolePage() {
  await requirePermission(PERMISSIONS.PLATFORM_MANAGE);

  const tenants = await db.tenant.findMany({
    include: {
      _count: {
        select: {
          users: true,
          employees: true,
          legalEntities: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Platform Super Admin Console"
        badge="Multi-Tenant Control Plane"
        description="Manage provisioned customer tenants, plans, and isolation boundaries."
      />

      <Card>
        <CardHeader>
          <CardTitle>Provisioned Tenants ({tenants.length})</CardTitle>
          <CardDescription>
            Each tenant is strictly isolated at the session and query boundary.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organization</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead>Industry</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Entities</TableHead>
                <TableHead className="text-right">Employees</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tenants.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-medium">{t.name}</TableCell>
                  <TableCell className="font-mono text-xs">{t.slug}</TableCell>
                  <TableCell>{t.industry}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{t.plan}</Badge>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={t.status} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {t._count.legalEntities}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {t._count.employees}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
