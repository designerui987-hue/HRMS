import { db } from "@/lib/db";
import type { AuthenticatedSession } from "@/modules/auth/session";
import { writeAuditLog } from "@/modules/audit/logger";
import { AuthorizationError, hasPermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";

export async function getLeaveOverviewForSession(session: AuthenticatedSession) {
  const canApprove = hasPermission(session, PERMISSIONS.LEAVE_APPROVE);
  const canManagePolicy = hasPermission(session, PERMISSIONS.LEAVE_POLICY_WRITE);

  const [leaveTypes, myBalances, myRequests, teamRequests, holidays] =
    await Promise.all([
      db.leaveType.findMany({
        where: { tenantId: session.tenantId },
        orderBy: { code: "asc" },
      }),
      session.employeeId
        ? db.leaveBalance.findMany({
            where: {
              tenantId: session.tenantId,
              employeeId: session.employeeId,
              year: 2026,
            },
            include: { leaveType: true },
            orderBy: { leaveType: { code: "asc" } },
          })
        : Promise.resolve([]),
      session.employeeId
        ? db.leaveRequest.findMany({
            where: {
              tenantId: session.tenantId,
              employeeId: session.employeeId,
            },
            include: { leaveType: { select: { code: true, name: true } } },
            orderBy: { createdAt: "desc" },
            take: 25,
          })
        : Promise.resolve([]),
      canApprove
        ? db.leaveRequest.findMany({
            where: { tenantId: session.tenantId },
            include: {
              leaveType: { select: { code: true, name: true } },
              employee: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  employeeCode: true,
                  department: { select: { name: true } },
                },
              },
            },
            orderBy: [{ status: "desc" }, { createdAt: "desc" }],
            take: 50,
          })
        : Promise.resolve([]),
      db.holiday.findMany({
        where: { tenantId: session.tenantId },
        orderBy: { date: "asc" },
      }),
    ]);

  return {
    leaveTypes,
    myBalances,
    myRequests,
    teamRequests,
    holidays,
    canApprove,
    canManagePolicy,
    canApply: hasPermission(session, PERMISSIONS.LEAVE_APPLY),
  };
}

export async function applyLeaveForSession(
  session: AuthenticatedSession,
  input: {
    leaveTypeId: string;
    startDate: Date;
    endDate: Date;
    days: number;
    reason: string;
  }
) {
  if (!session.employeeId) {
    throw new Error("No employee profile linked to this account");
  }
  if (input.endDate < input.startDate) {
    throw new Error("End date cannot be before start date");
  }
  if (input.days <= 0) {
    throw new Error("Leave days must be greater than zero");
  }

  const leaveType = await db.leaveType.findFirst({
    where: { id: input.leaveTypeId, tenantId: session.tenantId },
  });
  if (!leaveType) {
    throw new Error("Invalid leave type for this organization");
  }

  const year = input.startDate.getUTCFullYear();

  const request = await db.$transaction(async (tx) => {
    const balance = await tx.leaveBalance.findUnique({
      where: {
        employeeId_leaveTypeId_year: {
          employeeId: session.employeeId!,
          leaveTypeId: input.leaveTypeId,
          year,
        },
      },
    });

    if (!balance) {
      throw new Error(`No leave balance allocated for ${leaveType.name} in ${year}`);
    }

    const available = balance.allocated - balance.used - balance.pending;
    if (available < input.days) {
      throw new Error(
        `Insufficient ${leaveType.code} balance: ${available} days available, requested ${input.days}`
      );
    }

    const created = await tx.leaveRequest.create({
      data: {
        tenantId: session.tenantId,
        employeeId: session.employeeId!,
        leaveTypeId: input.leaveTypeId,
        startDate: input.startDate,
        endDate: input.endDate,
        days: input.days,
        reason: input.reason,
        status: "PENDING",
      },
    });

    await tx.leaveBalance.update({
      where: { id: balance.id },
      data: { pending: { increment: input.days } },
    });

    return created;
  });

  await writeAuditLog({
    tenantId: session.tenantId,
    actorId: session.userId,
    action: "LEAVE_APPLY",
    entityType: "LeaveRequest",
    entityId: request.id,
    metadata: { leaveType: leaveType.code, days: input.days },
  });

  return request;
}

export async function decideLeaveRequestForSession(
  session: AuthenticatedSession,
  requestId: string,
  decision: "APPROVED" | "REJECTED",
  decisionNote?: string
) {
  const existing = await db.leaveRequest.findFirst({
    where: { id: requestId, tenantId: session.tenantId },
    include: { employee: { select: { managerId: true } } },
  });
  if (!existing) {
    return null;
  }
  if (existing.status !== "PENDING") {
    throw new Error(`Leave request is already ${existing.status}`);
  }
  if (session.employeeId && existing.employeeId === session.employeeId) {
    throw new AuthorizationError("Cannot approve or reject your own leave request", 403);
  }

  const isOrgHrApprover =
    hasPermission(session, PERMISSIONS.EMPLOYEES_WRITE) ||
    hasPermission(session, PERMISSIONS.LEAVE_POLICY_WRITE);
  if (!isOrgHrApprover && existing.employee.managerId !== session.employeeId) {
    throw new AuthorizationError(
      "Managers can only approve leave requests for their direct reports",
      403
    );
  }

  const year = existing.startDate.getUTCFullYear();
  const updated = await db.$transaction(async (tx) => {
    const claim = await tx.leaveRequest.updateMany({
      where: { id: existing.id, status: "PENDING" },
      data: {
        status: decision,
        approverId: session.userId,
        decisionNote: decisionNote ?? null,
        decidedAt: new Date(),
      },
    });
    if (claim.count === 0) {
      throw new Error("Leave request was already processed");
    }

    const reqRecord = await tx.leaveRequest.findUniqueOrThrow({
      where: { id: existing.id },
    });

    const balance = await tx.leaveBalance.findUnique({
      where: {
        employeeId_leaveTypeId_year: {
          employeeId: existing.employeeId,
          leaveTypeId: existing.leaveTypeId,
          year,
        },
      },
    });

    if (balance) {
      await tx.leaveBalance.update({
        where: { id: balance.id },
        data: {
          pending: Math.max(0, balance.pending - existing.days),
          ...(decision === "APPROVED"
            ? { used: { increment: existing.days } }
            : {}),
        },
      });
    }

    return reqRecord;
  });

  await writeAuditLog({
    tenantId: session.tenantId,
    actorId: session.userId,
    action: `LEAVE_${decision}`,
    entityType: "LeaveRequest",
    entityId: existing.id,
    metadata: { days: existing.days, decisionNote },
  });

  return updated;
}

export async function cancelLeaveRequestForSession(
  session: AuthenticatedSession,
  requestId: string
) {
  const existing = await db.leaveRequest.findFirst({
    where: {
      id: requestId,
      tenantId: session.tenantId,
      employeeId: session.employeeId ?? "__none__",
    },
  });
  if (!existing) {
    return null;
  }
  if (existing.status !== "PENDING") {
    throw new Error("Only pending leave requests can be cancelled");
  }

  const year = existing.startDate.getUTCFullYear();
  const updated = await db.$transaction(async (tx) => {
    const reqRecord = await tx.leaveRequest.update({
      where: { id: existing.id },
      data: { status: "CANCELLED" },
    });

    const balance = await tx.leaveBalance.findUnique({
      where: {
        employeeId_leaveTypeId_year: {
          employeeId: existing.employeeId,
          leaveTypeId: existing.leaveTypeId,
          year,
        },
      },
    });
    if (balance) {
      await tx.leaveBalance.update({
        where: { id: balance.id },
        data: { pending: Math.max(0, balance.pending - existing.days) },
      });
    }

    return reqRecord;
  });

  await writeAuditLog({
    tenantId: session.tenantId,
    actorId: session.userId,
    action: "LEAVE_CANCEL",
    entityType: "LeaveRequest",
    entityId: existing.id,
  });

  return updated;
}

export async function createHolidayForSession(
  session: AuthenticatedSession,
  input: { name: string; date: Date; isOptional: boolean }
) {
  const holiday = await db.holiday.create({
    data: {
      tenantId: session.tenantId,
      name: input.name,
      date: input.date,
      isOptional: input.isOptional,
    },
  });

  await writeAuditLog({
    tenantId: session.tenantId,
    actorId: session.userId,
    action: "HOLIDAY_CREATE",
    entityType: "Holiday",
    entityId: holiday.id,
    metadata: { name: holiday.name },
  });

  return holiday;
}
