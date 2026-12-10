import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { ModulePlaceholder } from "@/components/layout/module-page";

export default async function AttendancePage() {
  await requirePermission(PERMISSIONS.ATTENDANCE_READ);
  return (
    <ModulePlaceholder
      title="Time & Attendance"
      description="Web/PWA check-in, shift schedules, regularization, and overtime."
      phase="Phase 3"
      capabilities={["Daily attendance register","Shift rotations","Regularization approvals","Biometric sync"]}
    />
  );
}
