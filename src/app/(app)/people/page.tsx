import { db } from "@/lib/db";
import { hasPermission, requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { listEmployeesForSession } from "@/modules/employees/service";
import { PeopleDirectory } from "@/components/people/people-directory";

export default async function PeoplePage() {
  const session = await requirePermission(PERMISSIONS.EMPLOYEES_READ);

  const [employees, departments, locations, legalEntities] = await Promise.all([
    listEmployeesForSession(session),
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
  ]);

  const serializedEmployees = employees.map((emp) => ({
    id: emp.id,
    employeeCode: emp.employeeCode,
    firstName: emp.firstName,
    lastName: emp.lastName,
    workEmail: emp.workEmail,
    designation: emp.designation,
    status: emp.status,
    dateOfJoining: emp.dateOfJoining.toISOString(),
    annualCtcInr: emp.annualCtcInr,
    panNumber: emp.panNumber,
    isSensitiveMasked: emp.isSensitiveMasked,
    department: emp.department ? { id: emp.department.id, name: emp.department.name } : null,
    location: emp.location
      ? { id: emp.location.id, city: emp.location.city, state: emp.location.state }
      : null,
    legalEntity: {
      id: emp.legalEntity.id,
      name: emp.legalEntity.name,
      code: emp.legalEntity.code,
    },
  }));

  return (
    <PeopleDirectory
      initialEmployees={serializedEmployees}
      departments={departments}
      locations={locations}
      legalEntities={legalEntities}
      canCreate={hasPermission(session, PERMISSIONS.EMPLOYEES_WRITE)}
      canReadSensitive={hasPermission(session, PERMISSIONS.EMPLOYEES_READ_SENSITIVE)}
    />
  );
}
