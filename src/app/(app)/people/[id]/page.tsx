import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { hasPermission, requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { getEmployeeProfileForSession } from "@/modules/employees/service";
import { EmployeeProfileClient } from "@/components/people/employee-profile-client";

export default async function EmployeeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requirePermission(PERMISSIONS.EMPLOYEES_READ);
  const { id } = await params;

  const [employee, departments, locations, legalEntities, managerRows] =
    await Promise.all([
      getEmployeeProfileForSession(session, id),
      db.department.findMany({
        where: { tenantId: session.tenantId },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
      db.location.findMany({
        where: { tenantId: session.tenantId },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
      db.legalEntity.findMany({
        where: { tenantId: session.tenantId },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
      db.employee.findMany({
        where: { tenantId: session.tenantId, deletedAt: null },
        select: { id: true, firstName: true, lastName: true, employeeCode: true },
        orderBy: { employeeCode: "asc" },
      }),
    ]);

  if (!employee) {
    notFound();
  }

  return (
    <EmployeeProfileClient
      employee={{
        ...employee,
        dateOfJoining: employee.dateOfJoining.toISOString(),
        dateOfExit: employee.dateOfExit?.toISOString() ?? null,
        records: employee.records.map((r) => ({
          id: r.id,
          eventType: r.eventType,
          effectiveDate: r.effectiveDate.toISOString(),
          designation: r.designation,
          department: r.department,
          annualCtcInr: employee.isSensitiveMasked ? null : r.annualCtcInr,
          notes: r.notes,
        })),
        documents: employee.documents.map((d) => ({
          id: d.id,
          title: d.title,
          category: d.category,
          version: d.version,
          createdAt: d.createdAt.toISOString(),
        })),
      }}
      departments={departments}
      locations={locations}
      legalEntities={legalEntities}
      managers={managerRows.map((m) => ({
        id: m.id,
        name: `${m.firstName} ${m.lastName}`,
        employeeCode: m.employeeCode,
      }))}
      canEdit={hasPermission(session, PERMISSIONS.EMPLOYEES_WRITE)}
      canDeactivate={hasPermission(session, PERMISSIONS.EMPLOYEES_DEACTIVATE)}
      canReadSensitive={hasPermission(session, PERMISSIONS.EMPLOYEES_READ_SENSITIVE)}
    />
  );
}
