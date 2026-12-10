import { db } from "@/lib/db";
import type { AuthenticatedSession } from "@/modules/auth/session";
import { writeAuditLog } from "@/modules/audit/logger";
import { hasPermission } from "@/modules/rbac/guard";
import { applySensitiveMasking } from "@/modules/rbac/masking";
import { PERMISSIONS } from "@/modules/rbac/permissions";

export interface ListEmployeesFilter {
  search?: string;
  departmentId?: string;
  status?: string;
  legalEntityId?: string;
}

export async function listEmployeesForSession(
  session: AuthenticatedSession,
  filter: ListEmployeesFilter = {}
) {
  const canReadSensitive = hasPermission(
    session,
    PERMISSIONS.EMPLOYEES_READ_SENSITIVE
  );

  const search = filter.search?.trim();

  const rows = await db.employee.findMany({
    where: {
      tenantId: session.tenantId,
      deletedAt: null,
      ...(filter.departmentId ? { departmentId: filter.departmentId } : {}),
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.legalEntityId ? { legalEntityId: filter.legalEntityId } : {}),
      ...(search
        ? {
            OR: [
              { firstName: { contains: search } },
              { lastName: { contains: search } },
              { workEmail: { contains: search } },
              { employeeCode: { contains: search } },
              { designation: { contains: search } },
            ],
          }
        : {}),
    },
    include: {
      department: { select: { id: true, name: true, code: true } },
      location: { select: { id: true, name: true, city: true, state: true } },
      legalEntity: { select: { id: true, name: true, code: true } },
      manager: {
        select: { id: true, firstName: true, lastName: true, employeeCode: true },
      },
    },
    orderBy: { employeeCode: "asc" },
  });

  return rows.map((emp) => applySensitiveMasking(emp, canReadSensitive));
}

export interface CreateEmployeeInput {
  employeeCode: string;
  firstName: string;
  lastName: string;
  workEmail: string;
  phone?: string;
  designation: string;
  grade?: string;
  legalEntityId: string;
  departmentId?: string;
  locationId?: string;
  managerId?: string;
  dateOfJoining: Date;
  annualCtcInr: number;
}

export async function createEmployeeForSession(
  session: AuthenticatedSession,
  input: CreateEmployeeInput
) {
  // Verify referenced legalEntity belongs to caller's tenant
  const entity = await db.legalEntity.findFirst({
    where: { id: input.legalEntityId, tenantId: session.tenantId },
    select: { id: true },
  });
  if (!entity) {
    throw new Error("Invalid legal entity for this tenant");
  }

  const created = await db.$transaction(async (tx) => {
    const emp = await tx.employee.create({
      data: {
        tenantId: session.tenantId,
        legalEntityId: input.legalEntityId,
        departmentId: input.departmentId ?? null,
        locationId: input.locationId ?? null,
        managerId: input.managerId ?? null,
        employeeCode: input.employeeCode,
        firstName: input.firstName,
        lastName: input.lastName,
        workEmail: input.workEmail.toLowerCase(),
        phone: input.phone ?? null,
        designation: input.designation,
        grade: input.grade ?? null,
        status: "ACTIVE",
        dateOfJoining: input.dateOfJoining,
        annualCtcInr: input.annualCtcInr,
      },
    });

    await tx.employmentRecord.create({
      data: {
        employeeId: emp.id,
        eventType: "HIRE",
        effectiveDate: input.dateOfJoining,
        designation: input.designation,
        annualCtcInr: input.annualCtcInr,
        notes: "Initial hire record",
      },
    });

    return emp;
  });

  await writeAuditLog({
    tenantId: session.tenantId,
    actorId: session.userId,
    action: "EMPLOYEE_CREATE",
    entityType: "Employee",
    entityId: created.id,
    metadata: { employeeCode: created.employeeCode, workEmail: created.workEmail },
  });

  return created;
}

export async function getEmployeeProfileForSession(
  session: AuthenticatedSession,
  employeeId: string
) {
  const canReadSensitive = hasPermission(
    session,
    PERMISSIONS.EMPLOYEES_READ_SENSITIVE
  );

  const employee = await db.employee.findFirst({
    where: {
      id: employeeId,
      tenantId: session.tenantId,
      deletedAt: null,
    },
    include: {
      department: { select: { id: true, name: true, code: true } },
      businessUnit: { select: { id: true, name: true, code: true } },
      location: { select: { id: true, name: true, city: true, state: true } },
      legalEntity: { select: { id: true, name: true, code: true, ptState: true } },
      manager: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          employeeCode: true,
          designation: true,
        },
      },
      directReports: {
        where: { deletedAt: null },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          employeeCode: true,
          designation: true,
          status: true,
        },
        orderBy: { employeeCode: "asc" },
      },
      records: {
        orderBy: { effectiveDate: "desc" },
      },
      documents: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!employee) {
    return null;
  }

  if (canReadSensitive) {
    await writeAuditLog({
      tenantId: session.tenantId,
      actorId: session.userId,
      action: "EMPLOYEE_VIEW_SENSITIVE",
      entityType: "Employee",
      entityId: employee.id,
    });
  }

  return applySensitiveMasking(employee, canReadSensitive);
}

export interface UpdateEmployeeInput {
  firstName?: string;
  lastName?: string;
  personalEmail?: string | null;
  phone?: string | null;
  designation?: string;
  grade?: string | null;
  employmentType?: string;
  legalEntityId?: string;
  businessUnitId?: string | null;
  departmentId?: string | null;
  locationId?: string | null;
  managerId?: string | null;
  panNumber?: string | null;
  aadhaarLast4?: string | null;
  uanNumber?: string | null;
  bankName?: string | null;
  bankAccountNo?: string | null;
  ifscCode?: string | null;
}

export async function updateEmployeeForSession(
  session: AuthenticatedSession,
  employeeId: string,
  input: UpdateEmployeeInput
) {
  const existing = await db.employee.findFirst({
    where: { id: employeeId, tenantId: session.tenantId, deletedAt: null },
    select: { id: true },
  });

  if (!existing) {
    return null;
  }

  if (input.legalEntityId) {
    const entity = await db.legalEntity.findFirst({
      where: { id: input.legalEntityId, tenantId: session.tenantId },
      select: { id: true },
    });
    if (!entity) {
      throw new Error("Invalid legal entity for this tenant");
    }
  }

  if (input.managerId === employeeId) {
    throw new Error("An employee cannot report to themselves");
  }

  const canWriteSensitive = hasPermission(
    session,
    PERMISSIONS.EMPLOYEES_READ_SENSITIVE
  );

  const updated = await db.employee.update({
    where: { id: employeeId },
    data: {
      ...(input.firstName !== undefined ? { firstName: input.firstName } : {}),
      ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
      ...(input.personalEmail !== undefined ? { personalEmail: input.personalEmail } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.designation !== undefined ? { designation: input.designation } : {}),
      ...(input.grade !== undefined ? { grade: input.grade } : {}),
      ...(input.employmentType !== undefined ? { employmentType: input.employmentType } : {}),
      ...(input.legalEntityId !== undefined ? { legalEntityId: input.legalEntityId } : {}),
      ...(input.businessUnitId !== undefined ? { businessUnitId: input.businessUnitId } : {}),
      ...(input.departmentId !== undefined ? { departmentId: input.departmentId } : {}),
      ...(input.locationId !== undefined ? { locationId: input.locationId } : {}),
      ...(input.managerId !== undefined ? { managerId: input.managerId } : {}),
      ...(canWriteSensitive && input.panNumber !== undefined
        ? { panNumber: input.panNumber }
        : {}),
      ...(canWriteSensitive && input.aadhaarLast4 !== undefined
        ? { aadhaarLast4: input.aadhaarLast4 }
        : {}),
      ...(canWriteSensitive && input.uanNumber !== undefined
        ? { uanNumber: input.uanNumber }
        : {}),
      ...(canWriteSensitive && input.bankName !== undefined
        ? { bankName: input.bankName }
        : {}),
      ...(canWriteSensitive && input.bankAccountNo !== undefined
        ? { bankAccountNo: input.bankAccountNo }
        : {}),
      ...(canWriteSensitive && input.ifscCode !== undefined
        ? { ifscCode: input.ifscCode }
        : {}),
    },
  });

  await writeAuditLog({
    tenantId: session.tenantId,
    actorId: session.userId,
    action: "EMPLOYEE_UPDATE",
    entityType: "Employee",
    entityId: employeeId,
    metadata: { updatedFields: Object.keys(input) },
  });

  return updated;
}

export type LifecycleEventType =
  | "CONFIRMATION"
  | "PROMOTION"
  | "TRANSFER"
  | "COMPENSATION_REVISION"
  | "NOTICE"
  | "EXIT";

export interface LifecycleTransitionInput {
  eventType: LifecycleEventType;
  effectiveDate: Date;
  designation?: string;
  departmentId?: string | null;
  locationId?: string | null;
  annualCtcInr?: number;
  notes?: string;
}

const EVENT_TO_STATUS: Partial<Record<LifecycleEventType, string>> = {
  CONFIRMATION: "ACTIVE",
  NOTICE: "NOTICE",
  EXIT: "EXITED",
};

export async function transitionEmployeeLifecycle(
  session: AuthenticatedSession,
  employeeId: string,
  input: LifecycleTransitionInput
) {
  const existing = await db.employee.findFirst({
    where: { id: employeeId, tenantId: session.tenantId, deletedAt: null },
    include: { department: { select: { name: true } } },
  });

  if (!existing) {
    return null;
  }

  let nextDeptName = existing.department?.name ?? null;
  if (input.departmentId) {
    const dept = await db.department.findFirst({
      where: { id: input.departmentId, tenantId: session.tenantId },
      select: { name: true },
    });
    if (!dept) {
      throw new Error("Invalid department for this tenant");
    }
    nextDeptName = dept.name;
  }

  const nextStatus = EVENT_TO_STATUS[input.eventType] ?? existing.status;
  const nextDesignation = input.designation?.trim() || existing.designation;
  const nextCtc =
    input.annualCtcInr !== undefined ? input.annualCtcInr : existing.annualCtcInr;

  const result = await db.$transaction(async (tx) => {
    const updated = await tx.employee.update({
      where: { id: employeeId },
      data: {
        status: nextStatus,
        designation: nextDesignation,
        annualCtcInr: nextCtc,
        ...(input.departmentId !== undefined ? { departmentId: input.departmentId } : {}),
        ...(input.locationId !== undefined ? { locationId: input.locationId } : {}),
        ...(input.eventType === "EXIT" ? { dateOfExit: input.effectiveDate } : {}),
      },
    });

    const record = await tx.employmentRecord.create({
      data: {
        employeeId,
        eventType: input.eventType,
        effectiveDate: input.effectiveDate,
        designation: nextDesignation,
        department: nextDeptName,
        annualCtcInr: nextCtc,
        notes: input.notes ?? null,
      },
    });

    return { employee: updated, record };
  });

  await writeAuditLog({
    tenantId: session.tenantId,
    actorId: session.userId,
    action: `EMPLOYEE_LIFECYCLE_${input.eventType}`,
    entityType: "Employee",
    entityId: employeeId,
    metadata: {
      eventType: input.eventType,
      nextStatus,
      nextDesignation,
    },
  });

  return result;
}

export interface OrgChartNode {
  id: string;
  employeeCode: string;
  name: string;
  designation: string;
  status: string;
  departmentName: string | null;
  locationCity: string | null;
  legalEntityCode: string;
  managerId: string | null;
  children: OrgChartNode[];
}

export async function getOrgChartForSession(
  session: AuthenticatedSession
): Promise<OrgChartNode[]> {
  const employees = await db.employee.findMany({
    where: { tenantId: session.tenantId, deletedAt: null },
    include: {
      department: { select: { name: true } },
      location: { select: { city: true } },
      legalEntity: { select: { code: true } },
    },
    orderBy: { employeeCode: "asc" },
  });

  const nodeMap = new Map<string, OrgChartNode>();
  for (const emp of employees) {
    nodeMap.set(emp.id, {
      id: emp.id,
      employeeCode: emp.employeeCode,
      name: `${emp.firstName} ${emp.lastName}`,
      designation: emp.designation,
      status: emp.status,
      departmentName: emp.department?.name ?? null,
      locationCity: emp.location?.city ?? null,
      legalEntityCode: emp.legalEntity.code,
      managerId: emp.managerId,
      children: [],
    });
  }

  const roots: OrgChartNode[] = [];
  for (const node of nodeMap.values()) {
    if (node.managerId && nodeMap.has(node.managerId)) {
      nodeMap.get(node.managerId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}
