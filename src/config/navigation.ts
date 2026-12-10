import { PERMISSIONS, type PermissionCode } from "@/modules/rbac/permissions";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  group: "Core" | "Workforce" | "Talent" | "Operations" | "Platform";
  requiredPermission?: PermissionCode;
  platformOnly?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { id: "overview", label: "Overview", href: "/dashboard", group: "Core" },
  {
    id: "workspace",
    label: "My Workspace",
    href: "/workspace",
    group: "Core",
    requiredPermission: PERMISSIONS.SELF_READ,
  },
  {
    id: "people",
    label: "People",
    href: "/people",
    group: "Workforce",
    requiredPermission: PERMISSIONS.EMPLOYEES_READ,
  },
  {
    id: "attendance",
    label: "Time & Attendance",
    href: "/attendance",
    group: "Workforce",
    requiredPermission: PERMISSIONS.ATTENDANCE_READ,
  },
  {
    id: "leave",
    label: "Leave",
    href: "/leave",
    group: "Workforce",
    requiredPermission: PERMISSIONS.LEAVE_READ,
  },
  {
    id: "payroll",
    label: "Payroll & Finance",
    href: "/payroll",
    group: "Workforce",
    requiredPermission: PERMISSIONS.PAYROLL_READ,
  },
  {
    id: "recruitment",
    label: "Recruitment",
    href: "/recruitment",
    group: "Talent",
    requiredPermission: PERMISSIONS.RECRUITMENT_READ,
  },
  {
    id: "onboarding",
    label: "Onboarding",
    href: "/onboarding",
    group: "Talent",
    requiredPermission: PERMISSIONS.ONBOARDING_READ,
  },
  {
    id: "performance",
    label: "Performance",
    href: "/performance",
    group: "Talent",
    requiredPermission: PERMISSIONS.PERFORMANCE_READ,
  },
  {
    id: "learning",
    label: "Learning & Development",
    href: "/learning",
    group: "Talent",
    requiredPermission: PERMISSIONS.LEARNING_READ,
  },
  {
    id: "expenses",
    label: "Expenses",
    href: "/expenses",
    group: "Operations",
    requiredPermission: PERMISSIONS.EXPENSES_READ,
  },
  {
    id: "assets",
    label: "Assets",
    href: "/assets",
    group: "Operations",
    requiredPermission: PERMISSIONS.ASSETS_READ,
  },
  {
    id: "documents",
    label: "Documents",
    href: "/documents",
    group: "Operations",
    requiredPermission: PERMISSIONS.DOCUMENTS_READ,
  },
  {
    id: "engagement",
    label: "Engagement",
    href: "/engagement",
    group: "Operations",
    requiredPermission: PERMISSIONS.ENGAGEMENT_READ,
  },
  {
    id: "helpdesk",
    label: "HR Service Desk",
    href: "/helpdesk",
    group: "Operations",
    requiredPermission: PERMISSIONS.HELPDESK_READ,
  },
  {
    id: "workflows",
    label: "Workflow Automation",
    href: "/workflows",
    group: "Platform",
    requiredPermission: PERMISSIONS.WORKFLOWS_READ,
  },
  {
    id: "reports",
    label: "Reports & Analytics",
    href: "/reports",
    group: "Platform",
    requiredPermission: PERMISSIONS.REPORTS_READ,
  },
  {
    id: "integrations",
    label: "Integrations",
    href: "/integrations",
    group: "Platform",
    requiredPermission: PERMISSIONS.INTEGRATIONS_MANAGE,
  },
  {
    id: "admin",
    label: "Administration",
    href: "/admin",
    group: "Platform",
    requiredPermission: PERMISSIONS.ADMIN_ROLES,
  },
  {
    id: "platform-console",
    label: "Platform Console",
    href: "/platform",
    group: "Platform",
    requiredPermission: PERMISSIONS.PLATFORM_MANAGE,
    platformOnly: true,
  },
];

export function filterNavItems(
  permissions: string[],
  roles: string[]
): NavItem[] {
  const isSuperAdmin = roles.includes("PLATFORM_SUPER_ADMIN");
  return NAV_ITEMS.filter((item) => {
    if (item.platformOnly && !isSuperAdmin) return false;
    if (!item.requiredPermission) return true;
    return isSuperAdmin || permissions.includes(item.requiredPermission);
  });
}
