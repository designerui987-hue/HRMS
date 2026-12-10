import Link from "next/link";
import { ArrowUpRight, Bell, CheckCircle2, Clock, Shield } from "lucide-react";
import { requireSession } from "@/modules/rbac/guard";
import { getDashboardSummary } from "@/modules/dashboard/service";
import { formatIndianDate, formatIndianDateTime, formatInr } from "@/lib/format";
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

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              Welcome back, {session.name.split(" ")[0]}
            </h1>
            <Badge variant="secondary">
              {summary.primaryRole.replaceAll("_", " ")}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {session.tenantName} · Role-scoped operational overview
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" render={<Link href="/workspace" />}>
            My Workspace
          </Button>
          {session.permissions.includes("employees:read") && (
            <Button size="sm" render={<Link href="/people" />}>
              People Directory
              <ArrowUpRight data-icon="inline-end" />
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {summary.kpis.map((kpi) => (
          <Card key={kpi.id}>
            <CardHeader className="pb-2">
              <CardDescription>{kpi.label}</CardDescription>
              <CardTitle className="text-2xl font-semibold tabular-nums">
                {kpi.value}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">{kpi.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {summary.pendingLeaves.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">Pending Leave Approvals</CardTitle>
                  <CardDescription>
                    Requests awaiting manager or HR action
                  </CardDescription>
                </div>
                <Button variant="ghost" size="sm" render={<Link href="/leave" />}>
                  View all
                </Button>
              </div>
            </CardHeader>
            <CardContent>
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
                      <TableCell>{formatIndianDate(lr.startDate)}</TableCell>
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
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">Payroll Runs</CardTitle>
                  <CardDescription>
                    India-first payroll cycles & maker-checker status
                  </CardDescription>
                </div>
                <Button variant="ghost" size="sm" render={<Link href="/payroll" />}>
                  Open Payroll
                </Button>
              </div>
            </CardHeader>
            <CardContent>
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
                        <Badge variant="outline">
                          {run.status.replaceAll("_", " ")}
                        </Badge>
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

        {summary.departmentBreakdown.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Department Headcount</CardTitle>
              <CardDescription>
                Active employees across {session.tenantName}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {summary.departmentBreakdown.map((dept) => (
                <div
                  key={dept.name}
                  className="flex items-center justify-between border-b pb-2 last:border-b-0 last:pb-0"
                >
                  <span className="text-sm font-medium">{dept.name}</span>
                  <Badge variant="secondary" className="tabular-nums">
                    {dept.headcount}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <Card id="notifications">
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
              <div className="flex flex-col gap-3">
                {summary.notifications.map((n) => (
                  <div
                    key={n.id}
                    className="flex flex-col gap-1 rounded-lg border p-3"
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
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {summary.recentAudit.length > 0 && (
          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Shield className="size-4 text-muted-foreground" />
                <CardTitle className="text-base">Recent Security & Audit Trail</CardTitle>
              </div>
              <CardDescription>
                Immutable tenant-scoped audit events
              </CardDescription>
            </CardHeader>
            <CardContent>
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
      </div>
    </div>
  );
}
