import Link from "next/link";
import {
  ArrowUpRight,
  Bell,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  GitBranch,
  IndianRupee,
  Shield,
  UserCheck,
  Users,
} from "lucide-react";
import { requireSession } from "@/modules/rbac/guard";
import { getDashboardSummary } from "@/modules/dashboard/service";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { formatIndianDate, formatIndianDateTime, formatInr } from "@/lib/format";
import { KpiCard } from "@/components/shared/kpi-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { DepartmentChart } from "@/components/shared/department-chart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function DashboardPage() {
  const session = await requireSession();
  const summary = await getDashboardSummary(session);
  const perms = new Set(session.permissions);
  const isSuperAdmin = session.roles.includes("PLATFORM_SUPER_ADMIN");
  const can = (p: string) => isSuperAdmin || perms.has(p as never);

  const quickActions = [
    can(PERMISSIONS.ATTENDANCE_READ)
      ? { label: "Attendance & Check-In", href: "/attendance", icon: CalendarClock }
      : null,
    can(PERMISSIONS.LEAVE_READ)
      ? { label: "Leave & Holidays", href: "/leave", icon: CalendarDays }
      : null,
    can(PERMISSIONS.EMPLOYEES_READ)
      ? { label: "People Directory", href: "/people", icon: Users }
      : null,
    can(PERMISSIONS.ORG_READ)
      ? { label: "Organization Chart", href: "/people/org-chart", icon: GitBranch }
      : null,
    can(PERMISSIONS.PAYROLL_READ)
      ? { label: "Payroll & Payslips", href: "/payroll", icon: IndianRupee }
      : null,
    can(PERMISSIONS.SELF_READ)
      ? { label: "My Workspace", href: "/workspace", icon: UserCheck }
      : null,
  ].filter(Boolean) as Array<{
    label: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;

  return (
    <div className="atlas-dashboard flex flex-col gap-6">
      <section className="atlas-hero" aria-labelledby="dashboard-hero-title">
        <div className="atlas-hero-copy">
          <p className="atlas-hero-kicker">
            <span>VETANOS ATLAS</span>
            <span className="opacity-50">/</span>
            <span>{formatIndianDate(new Date())} · IST</span>
          </p>
          <h1 id="dashboard-hero-title" className="atlas-hero-title">
            People first.
            <br />
            <span>Work, in rhythm.</span>
          </h1>
          <p className="atlas-hero-description">
            Good day, {session.name.split(" ")[0]}. Your {session.tenantName} workspace brings
            people, time, leave and pay into one considered view.
          </p>
          <div className="atlas-hero-actions">
            <Button className="atlas-hero-primary" size="lg" render={<Link href="/workspace" />}>
              Open my workspace
              <ArrowUpRight data-icon="inline-end" />
            </Button>
            {can(PERMISSIONS.EMPLOYEES_READ) && (
              <Button className="atlas-hero-secondary" variant="outline" size="lg" render={<Link href="/people" />}>
                Explore people
              </Button>
            )}
          </div>
        </div>

        <div className="atlas-hero-art" aria-hidden="true">
          <div className="atlas-orbit" />
          <div className="atlas-orbit-inner" />
          <div className="atlas-hero-core">
            <strong>VO</strong>
            <span>ATLAS</span>
          </div>
          <span className="atlas-orbit-node atlas-orbit-node--top">CORE HR</span>
          <span className="atlas-orbit-node atlas-orbit-node--right">PAYROLL</span>
          <span className="atlas-orbit-node atlas-orbit-node--bottom">WORKFORCE</span>
          <span className="atlas-orbit-node atlas-orbit-node--left">TIME & LEAVE</span>
          <span className="atlas-hero-caption">ONE CONNECTED WORKSPACE</span>
        </div>
      </section>

      <section aria-label="Key metrics" className="atlas-stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summary.kpis.slice(0, 4).map((kpi) => (
          <KpiCard
            key={kpi.id}
            label={kpi.label}
            value={kpi.value}
            hint={kpi.hint}
            href={kpi.href}
          />
        ))}
      </section>

      <section className="grid gap-5 lg:grid-cols-3">
        {summary.departmentBreakdown.length > 0 && (
          <Card className="atlas-dashboard-card lg:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Department Distribution</CardTitle>
              <CardDescription>
                Active employee headcount across {session.tenantName}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DepartmentChart data={summary.departmentBreakdown} />
            </CardContent>
          </Card>
        )}

        <Card className={`atlas-dashboard-card ${summary.departmentBreakdown.length === 0 ? "lg:col-span-3" : ""}`}>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Quick Actions</CardTitle>
            <CardDescription>
              Shortcuts scoped to your role permissions
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {quickActions.map((act) => {
              const Icon = act.icon;
              return (
                <Button
                  key={act.href}
                  variant="outline"
                  size="sm"
                  className="atlas-action-link justify-between"
                  render={<Link href={act.href} />}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="size-4 text-muted-foreground" />
                    {act.label}
                  </span>
                  <ArrowUpRight className="size-3.5 text-muted-foreground" />
                </Button>
              );
            })}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        {summary.pendingLeaves.length > 0 && (
          <Card className="atlas-dashboard-card">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Pending Leave Approvals</CardTitle>
                  <CardDescription>
                    Requests awaiting manager or HR action
                  </CardDescription>
                </div>
                <Button variant="ghost" size="sm" render={<Link href="/leave" />}>
                  Open Leave
                </Button>
              </div>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>From</TableHead>
                    <TableHead className="text-right">Days</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {summary.pendingLeaves.map((lr) => (
                    <TableRow key={lr.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">{lr.employeeName}</span>
                          <span className="text-xs text-muted-foreground">
                            {lr.employeeCode}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>{lr.leaveType}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatIndianDate(lr.startDate)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {lr.days}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {summary.payrollRuns.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Payroll Cycles</CardTitle>
                  <CardDescription>
                    Maker-checker status & net disbursement
                  </CardDescription>
                </div>
                <Button variant="ghost" size="sm" render={<Link href="/payroll" />}>
                  Open Payroll
                </Button>
              </div>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Period</TableHead>
                    <TableHead>Legal Entity</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Net Pay</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {summary.payrollRuns.map((run) => (
                    <TableRow key={run.id}>
                      <TableCell className="font-medium">
                        {run.periodLabel}
                      </TableCell>
                      <TableCell className="max-w-44 truncate">
                        {run.legalEntityName}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={run.status} />
                      </TableCell>
                      <TableCell className="text-right tabular-nums font-medium">
                        {formatInr(run.totalNetInr)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        <Card
          id="notifications"
          className={`atlas-dashboard-card ${
            summary.pendingLeaves.length === 0 && summary.payrollRuns.length === 0
              ? "lg:col-span-2"
              : ""
          }`}
        >
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bell className="size-4 text-muted-foreground" />
              <CardTitle className="text-base">Notifications</CardTitle>
            </div>
            <CardDescription>Recent alerts and action items</CardDescription>
          </CardHeader>
          <CardContent>
            {summary.notifications.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <CheckCircle2 className="size-6 text-muted-foreground" />
                  <EmptyTitle>All caught up</EmptyTitle>
                  <EmptyDescription>
                    No unread notifications in your inbox.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="flex flex-col gap-2.5">
                {summary.notifications.map((n) => (
                  <Link
                    key={n.id}
                    href={n.actionUrl ?? "/dashboard"}
                    className="atlas-action-link flex flex-col gap-1 rounded-xl border border-border/80 p-3 transition-colors hover:bg-muted/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">{n.title}</span>
                      <Badge variant="outline" className="text-[10px]">
                        {n.category}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{n.body}</p>
                    <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Clock className="size-3" />
                      {formatIndianDateTime(n.createdAt)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {summary.recentAudit.length > 0 && (
          <Card className="atlas-dashboard-card lg:col-span-2">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Shield className="size-4 text-muted-foreground" />
                <CardTitle className="text-base">Security & Audit Trail</CardTitle>
              </div>
              <CardDescription>
                Recent immutable tenant-scoped audit events
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Action</TableHead>
                    <TableHead>Entity</TableHead>
                    <TableHead>Actor</TableHead>
                    <TableHead className="text-right">Timestamp (IST)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {summary.recentAudit.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell>
                        <Badge variant="secondary" className="font-mono text-[11px]">
                          {entry.action}
                        </Badge>
                      </TableCell>
                      <TableCell>{entry.entityType}</TableCell>
                      <TableCell>{entry.actorName}</TableCell>
                      <TableCell className="text-right text-xs text-muted-foreground tabular-nums">
                        {formatIndianDateTime(entry.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}
