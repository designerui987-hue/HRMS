import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { getLeaveOverviewForSession } from "@/modules/leave/service";
import { LeaveClient } from "@/components/leave/leave-client";

export default async function LeavePage() {
  const session = await requirePermission(PERMISSIONS.LEAVE_READ);
  const overview = await getLeaveOverviewForSession(session);

  return (
    <LeaveClient
      leaveTypes={overview.leaveTypes}
      myBalances={overview.myBalances}
      myRequests={overview.myRequests.map((r) => ({
        id: r.id,
        startDate: r.startDate.toISOString(),
        endDate: r.endDate.toISOString(),
        days: r.days,
        reason: r.reason,
        status: r.status,
        leaveType: r.leaveType,
      }))}
      teamRequests={overview.teamRequests.map((r) => ({
        id: r.id,
        startDate: r.startDate.toISOString(),
        endDate: r.endDate.toISOString(),
        days: r.days,
        reason: r.reason,
        status: r.status,
        leaveType: r.leaveType,
        employee: r.employee,
      }))}
      holidays={overview.holidays.map((h) => ({
        id: h.id,
        name: h.name,
        date: h.date.toISOString(),
        isOptional: h.isOptional,
      }))}
      hasEmployeeProfile={Boolean(session.employeeId)}
      canApply={overview.canApply}
      canApprove={overview.canApprove}
      canManagePolicy={overview.canManagePolicy}
    />
  );
}
