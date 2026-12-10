import { db } from "@/lib/db";
import type { AuthenticatedSession } from "@/modules/auth/session";
import { hasPermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";

export interface DashboardSummary {
  primaryRole: string;
  kpis: Array<{
    id: string;
    label: string;
    value: string;
    hint: string;
  }>;
  pendingLeaves: Array<{
    id: string;
    employeeName: string;
    employeeCode: string;
    leaveType: string;
    days: number;
    startDate: string;
    status: string;
  }>;
  payrollRuns: Array<{
    id: string;
    periodLabel: string;
    legalEntityName: string;
    status: string;
    employeeCount: number;
    totalNetInr: number;
  }>;
  notifications: Array<{
    id: string;
    title: string;
    body: string;
    category: string;
    actionUrl: string | null;
    createdAt: string;
  }>;
  departmentBreakdown: Array<{
    name: string;
    headcount: number;
  }>;
  recentAudit: Array<{
    id: string;
    action: string;
    entityType: string;
    actorName: string;
    createdAt: string;
  }>;
}

export async function getDashboardSummary(
  session: AuthenticatedSession
): Promise<DashboardSummary> {
  const primaryRole = session.roles[0] ?? "EMPLOYEE";
  const canReadEmployees = hasPermission(session, PERMISSIONS.EMPLOYEES_READ);
  const canReadPayroll = hasPermission(session, PERMISSIONS.PAYROLL_READ);
  const canApproveLeave = hasPermission(session, PERMISSIONS.LEAVE_APPROVE);
  const canReadAudit = hasPermission(session, PERMISSIONS.AUDIT_READ);

  const [
    employeeCount,
    probationCount,
    pendingLeaveRows,
    payrollRunRows,
    notifications,
    departments,
    myLeaveBalances,
    auditRows,
  ] = await Promise.all([
    canReadEmployees
      ? db.employee.count({ where: { tenantId: session.tenantId, deletedAt: null } })
      : Promise.resolve(0),
    canReadEmployees
      ? db.employee.count({
          where: { tenantId: session.tenantId, status: "PROBATION", deletedAt: null },
        })
      : Promise.resolve(0),
    canApproveLeave
      ? db.leaveRequest.findMany({
          where: { tenantId: session.tenantId, status: "PENDING" },
          include: {
            employee: { select: { firstName: true, lastName: true, employeeCode: true } },
            leaveType: { select: { name: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 5,
        })
      : Promise.resolve([]),
    canReadPayroll
      ? db.payrollRun.findMany({
          where: { tenantId: session.tenantId },
          include: {
            period: { select: { label: true } },
            legalEntity: { select: { name: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 4,
        })
      : Promise.resolve([]),
    db.notification.findMany({
      where: { tenantId: session.tenantId, userId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    canReadEmployees
      ? db.department.findMany({
          where: { tenantId: session.tenantId },
          include: {
            _count: { select: { employees: true } },
          },
        })
      : Promise.resolve([]),
    session.employeeId
      ? db.leaveBalance.findMany({
          where: {
            tenantId: session.tenantId,
            employeeId: session.employeeId,
            year: 2026,
          },
          include: { leaveType: { select: { code: true, name: true } } },
        })
      : Promise.resolve([]),
    canReadAudit
      ? db.auditLog.findMany({
          where: { tenantId: session.tenantId },
          include: { actor: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
          take: 6,
        })
      : Promise.resolve([]),
  ]);

  const kpis: DashboardSummary["kpis"] = [];

  if (canReadEmployees) {
    kpis.push({
      id: "headcount",
      label: "Active Workforce",
      value: String(employeeCount),
      hint: `${probationCount} currently in probation`,
    });
  }

  if (canApproveLeave) {
    kpis.push({
      id: "pending-leaves",
      label: "Pending Leave Approvals",
      value: String(pendingLeaveRows.length),
      hint: "Awaiting manager/HR decision",
    });
  }

  if (canReadPayroll && payrollRunRows[0]) {
    const latestRun = payrollRunRows[0];
    kpis.push({
      id: "payroll-net",
      label: `${latestRun.period.label} Net Payroll`,
      value: new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }).format(latestRun.totalNetInr),
      hint: `Status: ${latestRun.status.replaceAll("_", " ")}`,
    });
  }

  if (myLeaveBalances.length > 0) {
    const totalRemaining = myLeaveBalances.reduce(
      (sum, b) => sum + (b.allocated - b.used - b.pending),
      0
    );
    kpis.push({
      id: "my-leave-balance",
      label: "My Leave Balance",
      value: `${totalRemaining} days`,
      hint: myLeaveBalances
        .map((b) => `${b.leaveType.code}: ${b.allocated - b.used - b.pending}`)
        .join(" · "),
    });
  }

  if (kpis.length < 3) {
    kpis.push({
      id: "shift-ist",
      label: "Assigned Shift",
      value: "09:30 – 18:30 IST",
      hint: "General Day Shift (15m grace)",
    });
  }

  return {
    primaryRole,
    kpis,
    pendingLeaves: pendingLeaveRows.map((lr) => ({
      id: lr.id,
      employeeName: `${lr.employee.firstName} ${lr.employee.lastName}`,
      employeeCode: lr.employee.employeeCode,
      leaveType: lr.leaveType.name,
      days: lr.days,
      startDate: lr.startDate.toISOString(),
      status: lr.status,
    })),
    payrollRuns: payrollRunRows.map((run) => ({
      id: run.id,
      periodLabel: run.period.label,
      legalEntityName: run.legalEntity.name,
      status: run.status,
      employeeCount: run.employeeCount,
      totalNetInr: run.totalNetInr,
    })),
    notifications: notifications.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      category: n.category,
      actionUrl: n.actionUrl,
      createdAt: n.createdAt.toISOString(),
    })),
    departmentBreakdown: departments.map((d) => ({
      name: d.name,
      headcount: d._count.employees,
    })),
    recentAudit: auditRows.map((a) => ({
      id: a.id,
      action: a.action,
      entityType: a.entityType,
      actorName: a.actor?.name ?? "System",
      createdAt: a.createdAt.toISOString(),
    })),
  };
}
