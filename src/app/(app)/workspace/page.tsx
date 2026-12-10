import { db } from "@/lib/db";
import { requireSession } from "@/modules/rbac/guard";
import { formatIndianDate, formatInr } from "@/lib/format";
import { maskBankAccount, maskPan } from "@/modules/rbac/masking";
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

export default async function WorkspacePage() {
  const session = await requireSession();

  const employee = session.employeeId
    ? await db.employee.findFirst({
        where: { id: session.employeeId, tenantId: session.tenantId },
        include: {
          department: { select: { name: true } },
          location: { select: { name: true, city: true, state: true } },
          legalEntity: { select: { name: true, ptState: true } },
          manager: { select: { firstName: true, lastName: true, designation: true } },
          leaveBalances: {
            where: { year: 2026 },
            include: { leaveType: { select: { code: true, name: true } } },
          },
        },
      })
    : null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="My Workspace"
        badge={employee?.employeeCode}
        description="Self-service profile, leave balances, and employment summary"
      />

      {!employee ? (
        <Card>
          <CardHeader>
            <CardTitle>No Employee Profile Linked</CardTitle>
            <CardDescription>
              This account is authenticated as {session.email} without an attached
              employee record.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle>
                    {employee.firstName} {employee.lastName}
                  </CardTitle>
                  <CardDescription>
                    {employee.designation} · {employee.employeeCode}
                  </CardDescription>
                </div>
                <StatusBadge status={employee.status} />
              </div>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <span className="text-xs text-muted-foreground">Work Email</span>
                <p className="font-medium">{employee.workEmail}</p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Department</span>
                <p className="font-medium">{employee.department?.name ?? "—"}</p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Legal Entity</span>
                <p className="font-medium">{employee.legalEntity.name}</p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Location</span>
                <p className="font-medium">
                  {employee.location
                    ? `${employee.location.city}, ${employee.location.state}`
                    : "—"}
                </p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Date of Joining</span>
                <p className="font-medium">
                  {formatIndianDate(employee.dateOfJoining)}
                </p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Reporting Manager</span>
                <p className="font-medium">
                  {employee.manager
                    ? `${employee.manager.firstName} ${employee.manager.lastName}`
                    : "Top of hierarchy"}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Statutory & Compensation Summary</CardTitle>
              <CardDescription>
                Sensitive identifiers are masked by default
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <span className="text-xs text-muted-foreground">Annual CTC</span>
                <p className="font-medium tabular-nums">
                  {formatInr(employee.annualCtcInr)}
                </p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">PAN (Masked)</span>
                <p className="font-mono text-xs">
                  {maskPan(employee.panNumber) ?? "—"}
                </p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Bank Account</span>
                <p className="font-mono text-xs">
                  {employee.bankName ?? "Bank"} ·{" "}
                  {maskBankAccount(employee.bankAccountNo) ?? "—"}
                </p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">PT State</span>
                <p className="font-medium">{employee.legalEntity.ptState}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>2026 Leave Balances</CardTitle>
              <CardDescription>
                Accrued, used, and pending leave days
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              {employee.leaveBalances.map((b) => {
                const available = b.allocated - b.used - b.pending;
                return (
                  <div key={b.id} className="rounded-lg border p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{b.leaveType.name}</span>
                      <Badge variant="outline">{b.leaveType.code}</Badge>
                    </div>
                    <p className="mt-2 text-2xl font-semibold tabular-nums">
                      {available} <span className="text-xs font-normal text-muted-foreground">days left</span>
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Allocated {b.allocated} · Used {b.used} · Pending {b.pending}
                    </p>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
