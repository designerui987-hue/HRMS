import { db } from "@/lib/db";
import type { AuthenticatedSession } from "@/modules/auth/session";
import { writeAuditLog } from "@/modules/audit/logger";
import { AuthorizationError, hasPermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";

/**
 * Normalizes a timestamp to an IST calendar date stored as UTC midnight
 * so daily attendance unique keys `[employeeId, date]` are consistent.
 */
export function toIstDateOnly(input: Date = new Date()): Date {
  const istString = input.toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  }); // YYYY-MM-DD
  return new Date(`${istString}T00:00:00.000Z`);
}

export async function getAttendanceOverviewForSession(
  session: AuthenticatedSession,
  dateInput?: string
) {
  const targetDate = dateInput
    ? new Date(`${dateInput}T00:00:00.000Z`)
    : toIstDateOnly();

  const canViewRegister =
    hasPermission(session, PERMISSIONS.ATTENDANCE_APPROVE) ||
    hasPermission(session, PERMISSIONS.EMPLOYEES_READ);

  const [shifts, myTodayRecord, myHistory, registerRows] = await Promise.all([
    db.shift.findMany({
      where: { tenantId: session.tenantId },
      orderBy: { code: "asc" },
    }),
    session.employeeId
      ? db.attendanceRecord.findUnique({
          where: {
            employeeId_date: {
              employeeId: session.employeeId,
              date: toIstDateOnly(),
            },
          },
          include: { shift: { select: { name: true, code: true, startTime: true, endTime: true } } },
        })
      : Promise.resolve(null),
    session.employeeId
      ? db.attendanceRecord.findMany({
          where: {
            tenantId: session.tenantId,
            employeeId: session.employeeId,
          },
          include: { shift: { select: { name: true, code: true } } },
          orderBy: { date: "desc" },
          take: 14,
        })
      : Promise.resolve([]),
    canViewRegister
      ? db.attendanceRecord.findMany({
          where: {
            tenantId: session.tenantId,
            OR: [{ date: targetDate }, { status: "REGULARIZATION_PENDING" }],
          },
          include: {
            employee: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                employeeCode: true,
                designation: true,
                department: { select: { name: true } },
              },
            },
            shift: { select: { name: true, code: true } },
          },
          orderBy: [{ status: "desc" }, { date: "desc" }],
          take: 50,
        })
      : Promise.resolve([]),
  ]);

  return {
    targetDate: targetDate.toISOString().slice(0, 10),
    shifts,
    myTodayRecord,
    myHistory,
    registerRows,
    canViewRegister,
    canApprove: hasPermission(session, PERMISSIONS.ATTENDANCE_APPROVE),
  };
}

export async function checkInForSession(
  session: AuthenticatedSession,
  source: "WEB" | "PWA" = "WEB"
) {
  if (!session.employeeId) {
    throw new Error("No employee profile linked to this account");
  }

  const today = toIstDateOnly();
  const existing = await db.attendanceRecord.findUnique({
    where: {
      employeeId_date: { employeeId: session.employeeId, date: today },
    },
  });

  if (existing?.checkInAt) {
    throw new Error("Already checked in for today");
  }

  const defaultShift = await db.shift.findFirst({
    where: { tenantId: session.tenantId },
    orderBy: { createdAt: "asc" },
  });

  const now = new Date();
  const record = await db.attendanceRecord.upsert({
    where: {
      employeeId_date: { employeeId: session.employeeId, date: today },
    },
    update: {
      checkInAt: now,
      status: "PRESENT",
      source,
      shiftId: defaultShift?.id ?? null,
    },
    create: {
      tenantId: session.tenantId,
      employeeId: session.employeeId,
      shiftId: defaultShift?.id ?? null,
      date: today,
      checkInAt: now,
      status: "PRESENT",
      source,
    },
  });

  await writeAuditLog({
    tenantId: session.tenantId,
    actorId: session.userId,
    action: "ATTENDANCE_CHECK_IN",
    entityType: "AttendanceRecord",
    entityId: record.id,
    metadata: { source, checkInAt: now.toISOString() },
  });

  return record;
}

export async function checkOutForSession(session: AuthenticatedSession) {
  if (!session.employeeId) {
    throw new Error("No employee profile linked to this account");
  }

  const today = toIstDateOnly();
  const existing = await db.attendanceRecord.findUnique({
    where: {
      employeeId_date: { employeeId: session.employeeId, date: today },
    },
  });

  if (!existing?.checkInAt) {
    throw new Error("Cannot check out before checking in today");
  }
  if (existing.checkOutAt) {
    throw new Error("Already checked out for today");
  }

  const now = new Date();
  const workMinutes = Math.max(
    1,
    Math.round((now.getTime() - existing.checkInAt.getTime()) / 60000)
  );
  const overtimeMins = Math.max(0, workMinutes - 540);
  const status = workMinutes < 240 ? "HALF_DAY" : "PRESENT";

  const updated = await db.attendanceRecord.update({
    where: { id: existing.id },
    data: {
      checkOutAt: now,
      workMinutes,
      overtimeMins,
      status,
    },
  });

  await writeAuditLog({
    tenantId: session.tenantId,
    actorId: session.userId,
    action: "ATTENDANCE_CHECK_OUT",
    entityType: "AttendanceRecord",
    entityId: updated.id,
    metadata: { workMinutes, overtimeMins, status },
  });

  return updated;
}

export async function submitRegularizationForSession(
  session: AuthenticatedSession,
  input: {
    date: string;
    checkInTime: string;
    checkOutTime: string;
    notes: string;
  }
) {
  if (!session.employeeId) {
    throw new Error("No employee profile linked to this account");
  }

  const dateObj = new Date(`${input.date}T00:00:00.000Z`);
  const checkInAt = new Date(`${input.date}T${input.checkInTime}:00+05:30`);
  const checkOutAt = new Date(`${input.date}T${input.checkOutTime}:00+05:30`);

  if (checkOutAt <= checkInAt) {
    throw new Error("Check-out time must be after check-in time");
  }

  const workMinutes = Math.round((checkOutAt.getTime() - checkInAt.getTime()) / 60000);
  const overtimeMins = Math.max(0, workMinutes - 540);

  const defaultShift = await db.shift.findFirst({
    where: { tenantId: session.tenantId },
    orderBy: { createdAt: "asc" },
  });

  const record = await db.attendanceRecord.upsert({
    where: {
      employeeId_date: { employeeId: session.employeeId, date: dateObj },
    },
    update: {
      checkInAt,
      checkOutAt,
      workMinutes,
      overtimeMins,
      status: "REGULARIZATION_PENDING",
      notes: input.notes,
    },
    create: {
      tenantId: session.tenantId,
      employeeId: session.employeeId,
      shiftId: defaultShift?.id ?? null,
      date: dateObj,
      checkInAt,
      checkOutAt,
      workMinutes,
      overtimeMins,
      status: "REGULARIZATION_PENDING",
      source: "WEB",
      notes: input.notes,
    },
  });

  await writeAuditLog({
    tenantId: session.tenantId,
    actorId: session.userId,
    action: "ATTENDANCE_REGULARIZATION_SUBMIT",
    entityType: "AttendanceRecord",
    entityId: record.id,
    metadata: { date: input.date, workMinutes },
  });

  return record;
}

export async function approveRegularizationForSession(
  session: AuthenticatedSession,
  recordId: string,
  decision: "APPROVE" | "REJECT",
  notes?: string
) {
  const record = await db.attendanceRecord.findFirst({
    where: { id: recordId, tenantId: session.tenantId },
    include: { employee: { select: { managerId: true } } },
  });
  if (!record) {
    return null;
  }
  if (session.employeeId && record.employeeId === session.employeeId) {
    throw new AuthorizationError(
      "Cannot approve or reject your own attendance regularization",
      403
    );
  }
  const isOrgHrApprover = hasPermission(session, PERMISSIONS.EMPLOYEES_WRITE);
  if (!isOrgHrApprover && record.employee.managerId !== session.employeeId) {
    throw new AuthorizationError(
      "Managers can only approve regularizations for their direct reports",
      403
    );
  }
  if (record.status !== "REGULARIZATION_PENDING") {
    throw new Error(`Attendance record is not pending regularization (${record.status})`);
  }

  const nextStatus = decision === "APPROVE" ? "REGULARIZED" : "ABSENT";
  const claim = await db.attendanceRecord.updateMany({
    where: { id: record.id, status: "REGULARIZATION_PENDING" },
    data: {
      status: nextStatus,
      notes: notes ? `${record.notes ?? ""} [Reviewer: ${notes}]`.trim() : record.notes,
    },
  });
  if (claim.count === 0) {
    throw new Error("Attendance regularization was already processed");
  }
  const updated = await db.attendanceRecord.findUniqueOrThrow({
    where: { id: record.id },
  });

  await writeAuditLog({
    tenantId: session.tenantId,
    actorId: session.userId,
    action: `ATTENDANCE_REGULARIZATION_${decision}`,
    entityType: "AttendanceRecord",
    entityId: record.id,
    metadata: { nextStatus },
  });

  return updated;
}

export async function createShiftForSession(
  session: AuthenticatedSession,
  input: {
    name: string;
    code: string;
    startTime: string;
    endTime: string;
    graceMinutes: number;
    weeklyOffDays: string;
  }
) {
  const shift = await db.shift.create({
    data: {
      tenantId: session.tenantId,
      name: input.name,
      code: input.code.toUpperCase(),
      startTime: input.startTime,
      endTime: input.endTime,
      graceMinutes: input.graceMinutes,
      weeklyOffDays: input.weeklyOffDays,
    },
  });

  await writeAuditLog({
    tenantId: session.tenantId,
    actorId: session.userId,
    action: "SHIFT_CREATE",
    entityType: "Shift",
    entityId: shift.id,
    metadata: { code: shift.code },
  });

  return shift;
}
