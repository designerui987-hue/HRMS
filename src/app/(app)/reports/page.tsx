import {
  Activity,
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  CircleDollarSign,
  Clock3,
  Users,
} from "lucide-react";
import { db } from "@/lib/db";
import { formatInr } from "@/lib/format";
import { DepartmentChart } from "@/components/shared/department-chart";
import { KpiCard } from "@/components/shared/kpi-card";
import { PageHeader } from "@/components/shared/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { hasPermission, requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";

interface StatusCount {
  status: string;
  _count: { _all: number };
}

function SignalBar({
  label,
  value,
  total,
  tone = "primary",
}: {
  label: string;
  value: number;
  total: number;
  tone?: "primary" | "teal" | "amber";
}) {
  const percentage = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
  return (
    <div className="atlas-signal-row">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className="text-sm font-semibold tabular-nums">{value.toLocaleString("en-IN")}</span>
      </div>
      <div
        className="atlas-signal-track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={value}
      >
        <span
          className={`atlas-signal-fill atlas-signal-fill--${tone}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

export default async function ReportsPage() {
  const session = await requirePermission(PERMISSIONS.REPORTS_READ);
  const now = new Date();
  const periodStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const canReadPayroll = hasPermission(session, PERMISSIONS.PAYROLL_READ);

  const [
    activeHeadcount,
    probationCount,
    newHireCount,
    exitsInPeriod,
    departmentGroups,
    departmentNames,
    attendanceGroups,
    leaveGroups,
    pendingLeaveCount,
    latestPayrollRun,
  ] = await Promise.all([
    db.employee.count({
      where: { tenantId: session.tenantId, status: "ACTIVE", deletedAt: null },
    }),
    db.employee.count({
      where: { tenantId: session.tenantId, status: "PROBATION", deletedAt: null },
    }),
    db.employee.count({
      where: {
        tenantId: session.tenantId,
        deletedAt: null,
        dateOfJoining: { gte: periodStart, lte: now },
      },
    }),
    db.employee.count({
      where: {
        tenantId: session.tenantId,
        deletedAt: null,
        dateOfExit: { gte: periodStart, lte: now },
      },
    }),
    db.employee.groupBy({
      by: ["departmentId"],
      where: {
        tenantId: session.tenantId,
        deletedAt: null,
        status: "ACTIVE",
        departmentId: { not: null },
      },
      _count: { _all: true },
    }),
    db.department.findMany({
      where: { tenantId: session.tenantId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    db.attendanceRecord.groupBy({
      by: ["status"],
      where: { tenantId: session.tenantId, date: { gte: periodStart, lte: now } },
      _count: { _all: true },
    }),
    db.leaveRequest.groupBy({
      by: ["status"],
      where: { tenantId: session.tenantId, createdAt: { gte: periodStart, lte: now } },
      _count: { _all: true },
    }),
    db.leaveRequest.count({
      where: { tenantId: session.tenantId, status: "PENDING" },
    }),
    canReadPayroll
      ? db.payrollRun.findFirst({
          where: { tenantId: session.tenantId },
          include: { period: { select: { label: true } } },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve(null),
  ]);

  const departmentMap = new Map(departmentNames.map((d) => [d.id, d.name]));
  const departmentData = departmentGroups
    .map((item) => ({
      name: item.departmentId ? departmentMap.get(item.departmentId) ?? "Unassigned" : "Unassigned",
      headcount: item._count._all,
    }))
    .sort((a, b) => b.headcount - a.headcount);

  const attendanceMap = new Map<string, number>(
    (attendanceGroups as StatusCount[]).map((item) => [item.status, item._count._all])
  );
  const leaveMap = new Map<string, number>(
    (leaveGroups as StatusCount[]).map((item) => [item.status, item._count._all])
  );

  const attendanceTotal = [...attendanceMap.values()].reduce((sum, value) => sum + value, 0);
  const leaveTotal = [...leaveMap.values()].reduce((sum, value) => sum + value, 0);
  const presentCount = attendanceMap.get("PRESENT") ?? 0;
  const attendanceCoverage = attendanceTotal > 0 ? Math.round((presentCount / attendanceTotal) * 100) : 0;

  return (
    <div className="atlas-analytics-page flex flex-col gap-6">
      <PageHeader
        eyebrow="INSIGHTS / PEOPLE OPERATIONS"
        title="Reports & Analytics"
        badge="Live workspace data"
        description="A clear read on workforce movement, time signals, leave activity and payroll outcomes across your tenant."
      />

      <section className="atlas-analytics-hero" aria-label="Analytics overview">
        <div className="atlas-analytics-hero-copy">
          <span className="atlas-analytics-kicker">
            <Activity className="size-3.5" />
            THE WORKFORCE PICTURE
          </span>
          <h2>People data, <span>in perspective.</span></h2>
          <p>
            A rolling 30-day view of the people and operating signals already recorded in VetanOS.
            Figures update from your tenant's current HR records.
          </p>
        </div>
        <div className="atlas-analytics-period">
          <span>REPORTING WINDOW</span>
          <strong>Last 30 days</strong>
          <small>{periodStart.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })} — {now.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</small>
        </div>
      </section>

      <section className="atlas-stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Workforce key metrics">
        <KpiCard
          label="Active workforce"
          value={activeHeadcount.toLocaleString("en-IN")}
          hint={`${probationCount} employees currently in probation`}
          href="/people"
        />
        <KpiCard
          label="New joiners · 30 days"
          value={newHireCount.toLocaleString("en-IN")}
          hint="Employees with a joining date in this period"
          href="/people"
        />
        <KpiCard
          label="Exits · 30 days"
          value={exitsInPeriod.toLocaleString("en-IN")}
          hint="Recorded employee exit dates in this period"
          href="/people"
        />
        <KpiCard
          label="Pending leave requests"
          value={pendingLeaveCount.toLocaleString("en-IN")}
          hint="Awaiting a decision across the tenant"
          href="/leave"
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <Card className="atlas-card-surface rounded-2xl">
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <CardTitle className="text-base">Workforce composition</CardTitle>
              <CardDescription>Active headcount by department</CardDescription>
            </div>
            <Badge variant="outline">People</Badge>
          </CardHeader>
          <CardContent>
            {departmentData.length > 0 ? (
              <DepartmentChart data={departmentData} />
            ) : (
              <Empty>
                <EmptyHeader>
                  <Users className="size-6 text-muted-foreground" />
                  <EmptyTitle>No department data yet</EmptyTitle>
                  <EmptyDescription>
                    Department headcount will appear once active employees are assigned to departments.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          </CardContent>
        </Card>

        <Card className="atlas-card-surface rounded-2xl">
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <CardTitle className="text-base">Time & attendance signals</CardTitle>
              <CardDescription>Attendance records created in the last 30 days</CardDescription>
            </div>
            <Badge variant="outline">Workforce</Badge>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="atlas-attendance-signal">
              <div>
                <span>Present records</span>
                <strong>{attendanceCoverage}%</strong>
              </div>
              <p>{presentCount.toLocaleString("en-IN")} of {attendanceTotal.toLocaleString("en-IN")} records are marked present.</p>
            </div>
            <div className="flex flex-col gap-4">
              <SignalBar label="Present" value={presentCount} total={attendanceTotal} tone="teal" />
              <SignalBar label="Absent" value={attendanceMap.get("ABSENT") ?? 0} total={attendanceTotal} tone="amber" />
              <SignalBar label="Half day" value={attendanceMap.get("HALF_DAY") ?? 0} total={attendanceTotal} tone="primary" />
              <SignalBar label="On leave" value={attendanceMap.get("ON_LEAVE") ?? 0} total={attendanceTotal} tone="primary" />
            </div>
            {attendanceTotal === 0 && (
              <p className="text-xs text-muted-foreground">No attendance records were found in this reporting window.</p>
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <Card className="atlas-card-surface rounded-2xl">
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <CardTitle className="text-base">Leave activity</CardTitle>
              <CardDescription>Requests created in the last 30 days</CardDescription>
            </div>
            <CalendarDays className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="atlas-analytics-mini-stat">
                <span>Total requests</span>
                <strong>{leaveTotal.toLocaleString("en-IN")}</strong>
              </div>
              <div className="atlas-analytics-mini-stat">
                <span>Awaiting review</span>
                <strong>{(leaveMap.get("PENDING") ?? 0).toLocaleString("en-IN")}</strong>
              </div>
            </div>
            <div className="flex flex-col gap-4">
              <SignalBar label="Approved" value={leaveMap.get("APPROVED") ?? 0} total={leaveTotal} tone="teal" />
              <SignalBar label="Pending" value={leaveMap.get("PENDING") ?? 0} total={leaveTotal} tone="amber" />
              <SignalBar label="Rejected" value={leaveMap.get("REJECTED") ?? 0} total={leaveTotal} tone="primary" />
              <SignalBar label="Cancelled" value={leaveMap.get("CANCELLED") ?? 0} total={leaveTotal} tone="primary" />
            </div>
          </CardContent>
        </Card>

        <Card className="atlas-card-surface rounded-2xl">
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <CardTitle className="text-base">Payroll snapshot</CardTitle>
              <CardDescription>Latest payroll run recorded for this tenant</CardDescription>
            </div>
            <CircleDollarSign className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {!canReadPayroll ? (
              <div className="atlas-analytics-restricted">
                <Clock3 className="size-5" />
                <div>
                  <strong>Payroll figures are restricted</strong>
                  <p>Your role does not include payroll read permission. Workforce analytics remain available.</p>
                </div>
              </div>
            ) : latestPayrollRun ? (
              <div className="atlas-payroll-snapshot">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.13em] text-muted-foreground">{latestPayrollRun.period.label}</span>
                  <Badge variant="outline">{latestPayrollRun.status.replaceAll("_", " ")}</Badge>
                </div>
                <strong>{formatInr(latestPayrollRun.totalNetInr)}</strong>
                <p>Net payroll · {latestPayrollRun.employeeCount.toLocaleString("en-IN")} employees</p>
                <a className="atlas-inline-link" href="/payroll">Open payroll <ArrowUpRight className="size-3.5" /></a>
              </div>
            ) : (
              <Empty>
                <EmptyHeader>
                  <BriefcaseBusiness className="size-6 text-muted-foreground" />
                  <EmptyTitle>No payroll run recorded</EmptyTitle>
                  <EmptyDescription>
                    Once a payroll cycle is created, its latest summary will appear here.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          </CardContent>
        </Card>
      </section>

      <div className="flex items-center justify-between border-t border-border/70 pt-4 text-xs text-muted-foreground">
        <span>Tenant-scoped reporting · Values reflect recorded HRMS data only</span>
        <span>Updated {now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} IST</span>
      </div>
    </div>
  );
}
