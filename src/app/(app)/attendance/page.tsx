import { hasPermission, requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { getAttendanceOverviewForSession } from "@/modules/attendance/service";
import {
  AttendanceClient,
  type SerializedAttendanceRow,
} from "@/components/attendance/attendance-client";

export default async function AttendancePage() {
  const session = await requirePermission(PERMISSIONS.ATTENDANCE_READ);
  const overview = await getAttendanceOverviewForSession(session);

  const serializeRow = (
    r: (typeof overview.myHistory)[number] | (typeof overview.registerRows)[number]
  ): SerializedAttendanceRow => ({
    id: r.id,
    date: r.date.toISOString(),
    checkInAt: r.checkInAt?.toISOString() ?? null,
    checkOutAt: r.checkOutAt?.toISOString() ?? null,
    workMinutes: r.workMinutes,
    overtimeMins: r.overtimeMins,
    status: r.status,
    source: r.source,
    notes: r.notes,
    shift: r.shift ? { name: r.shift.name, code: r.shift.code } : null,
    ...("employee" in r && r.employee ? { employee: r.employee } : {}),
  });

  return (
    <AttendanceClient
      targetDate={overview.targetDate}
      shifts={overview.shifts}
      myTodayRecord={
        overview.myTodayRecord ? serializeRow(overview.myTodayRecord) : null
      }
      myHistory={overview.myHistory.map(serializeRow)}
      registerRows={overview.registerRows.map(serializeRow)}
      hasEmployeeProfile={Boolean(session.employeeId)}
      canWrite={hasPermission(session, PERMISSIONS.ATTENDANCE_WRITE)}
      canViewRegister={overview.canViewRegister}
      canApprove={overview.canApprove}
    />
  );
}
