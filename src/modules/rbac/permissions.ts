export const PERMISSIONS = {
  // Platform
  PLATFORM_MANAGE: "platform:manage",

  // Overview & Self Service
  SELF_READ: "self:read",
  SELF_WRITE: "self:write",

  // People / Core HR
  EMPLOYEES_READ: "employees:read",
  EMPLOYEES_WRITE: "employees:write",
  EMPLOYEES_READ_SENSITIVE: "employees:read_sensitive",
  EMPLOYEES_DEACTIVATE: "employees:deactivate",
  ORG_READ: "org:read",
  ORG_WRITE: "org:write",

  // Time & Attendance
  ATTENDANCE_READ: "attendance:read",
  ATTENDANCE_WRITE: "attendance:write",
  ATTENDANCE_APPROVE: "attendance:approve",

  // Leave
  LEAVE_READ: "leave:read",
  LEAVE_APPLY: "leave:apply",
  LEAVE_APPROVE: "leave:approve",
  LEAVE_POLICY_WRITE: "leave:policy_write",

  // Payroll & Finance
  PAYROLL_READ: "payroll:read",
  PAYROLL_RUN: "payroll:run",
  PAYROLL_APPROVE: "payroll:approve",
  PAYROLL_DISBURSE: "payroll:disburse",

  // Recruitment & Onboarding
  RECRUITMENT_READ: "recruitment:read",
  RECRUITMENT_WRITE: "recruitment:write",
  ONBOARDING_READ: "onboarding:read",
  ONBOARDING_WRITE: "onboarding:write",

  // Performance & Learning
  PERFORMANCE_READ: "performance:read",
  PERFORMANCE_WRITE: "performance:write",
  LEARNING_READ: "learning:read",
  LEARNING_WRITE: "learning:write",

  // Operations
  EXPENSES_READ: "expenses:read",
  EXPENSES_SUBMIT: "expenses:submit",
  EXPENSES_APPROVE: "expenses:approve",
  ASSETS_READ: "assets:read",
  ASSETS_WRITE: "assets:write",
  DOCUMENTS_READ: "documents:read",
  DOCUMENTS_WRITE: "documents:write",
  ENGAGEMENT_READ: "engagement:read",
  ENGAGEMENT_WRITE: "engagement:write",
  HELPDESK_READ: "helpdesk:read",
  HELPDESK_WRITE: "helpdesk:write",

  // Automation, Reports, Integrations, Admin
  WORKFLOWS_READ: "workflows:read",
  WORKFLOWS_WRITE: "workflows:write",
  REPORTS_READ: "reports:read",
  INTEGRATIONS_MANAGE: "integrations:manage",
  ADMIN_ROLES: "admin:roles",
  AUDIT_READ: "audit:read",
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROLE_DEFINITIONS: Array<{
  code: string;
  name: string;
  description: string;
  permissions: PermissionCode[];
}> = [
  {
    code: "PLATFORM_SUPER_ADMIN",
    name: "Platform Super Admin",
    description: "Platform-wide multi-tenant administration and system health.",
    permissions: Object.values(PERMISSIONS),
  },
  {
    code: "TENANT_ADMIN",
    name: "Tenant Admin",
    description: "Full administrative control within the tenant organization.",
    permissions: Object.values(PERMISSIONS).filter(
      (p) => p !== PERMISSIONS.PLATFORM_MANAGE
    ),
  },
  {
    code: "HR_ADMIN",
    name: "HR Admin",
    description: "Manages core HR, people, policies, leave, onboarding, and HR operations.",
    permissions: [
      PERMISSIONS.SELF_READ,
      PERMISSIONS.SELF_WRITE,
      PERMISSIONS.EMPLOYEES_READ,
      PERMISSIONS.EMPLOYEES_WRITE,
      PERMISSIONS.EMPLOYEES_READ_SENSITIVE,
      PERMISSIONS.EMPLOYEES_DEACTIVATE,
      PERMISSIONS.ORG_READ,
      PERMISSIONS.ORG_WRITE,
      PERMISSIONS.ATTENDANCE_READ,
      PERMISSIONS.ATTENDANCE_APPROVE,
      PERMISSIONS.LEAVE_READ,
      PERMISSIONS.LEAVE_APPROVE,
      PERMISSIONS.LEAVE_POLICY_WRITE,
      PERMISSIONS.RECRUITMENT_READ,
      PERMISSIONS.RECRUITMENT_WRITE,
      PERMISSIONS.ONBOARDING_READ,
      PERMISSIONS.ONBOARDING_WRITE,
      PERMISSIONS.PERFORMANCE_READ,
      PERMISSIONS.PERFORMANCE_WRITE,
      PERMISSIONS.LEARNING_READ,
      PERMISSIONS.LEARNING_WRITE,
      PERMISSIONS.DOCUMENTS_READ,
      PERMISSIONS.DOCUMENTS_WRITE,
      PERMISSIONS.ENGAGEMENT_READ,
      PERMISSIONS.ENGAGEMENT_WRITE,
      PERMISSIONS.HELPDESK_READ,
      PERMISSIONS.HELPDESK_WRITE,
      PERMISSIONS.WORKFLOWS_READ,
      PERMISSIONS.REPORTS_READ,
      PERMISSIONS.AUDIT_READ,
    ],
  },
  {
    code: "HR_EXECUTIVE",
    name: "HR Executive",
    description: "Day-to-day HR operations, onboarding, and employee support.",
    permissions: [
      PERMISSIONS.SELF_READ,
      PERMISSIONS.SELF_WRITE,
      PERMISSIONS.EMPLOYEES_READ,
      PERMISSIONS.EMPLOYEES_WRITE,
      PERMISSIONS.ORG_READ,
      PERMISSIONS.ATTENDANCE_READ,
      PERMISSIONS.LEAVE_READ,
      PERMISSIONS.ONBOARDING_READ,
      PERMISSIONS.ONBOARDING_WRITE,
      PERMISSIONS.DOCUMENTS_READ,
      PERMISSIONS.HELPDESK_READ,
      PERMISSIONS.HELPDESK_WRITE,
    ],
  },
  {
    code: "PAYROLL_ADMIN",
    name: "Payroll Admin",
    description: "Configures salary structures, prepares payroll runs, and generates payslips.",
    permissions: [
      PERMISSIONS.SELF_READ,
      PERMISSIONS.SELF_WRITE,
      PERMISSIONS.EMPLOYEES_READ,
      PERMISSIONS.EMPLOYEES_READ_SENSITIVE,
      PERMISSIONS.ATTENDANCE_READ,
      PERMISSIONS.LEAVE_READ,
      PERMISSIONS.PAYROLL_READ,
      PERMISSIONS.PAYROLL_RUN,
      PERMISSIONS.EXPENSES_READ,
      PERMISSIONS.REPORTS_READ,
    ],
  },
  {
    code: "PAYROLL_REVIEWER",
    name: "Payroll Reviewer",
    description: "Maker-checker approver for payroll runs and statutory exceptions.",
    permissions: [
      PERMISSIONS.SELF_READ,
      PERMISSIONS.PAYROLL_READ,
      PERMISSIONS.PAYROLL_APPROVE,
      PERMISSIONS.REPORTS_READ,
      PERMISSIONS.AUDIT_READ,
    ],
  },
  {
    code: "FINANCE",
    name: "Finance",
    description: "Bank disbursements, expense reimbursements, and payroll reconciliation.",
    permissions: [
      PERMISSIONS.SELF_READ,
      PERMISSIONS.PAYROLL_READ,
      PERMISSIONS.PAYROLL_DISBURSE,
      PERMISSIONS.EXPENSES_READ,
      PERMISSIONS.EXPENSES_APPROVE,
      PERMISSIONS.REPORTS_READ,
    ],
  },
  {
    code: "RECRUITER",
    name: "Recruiter",
    description: "Manages job requisitions, candidate pipeline, interviews, and offers.",
    permissions: [
      PERMISSIONS.SELF_READ,
      PERMISSIONS.RECRUITMENT_READ,
      PERMISSIONS.RECRUITMENT_WRITE,
      PERMISSIONS.ONBOARDING_READ,
      PERMISSIONS.ORG_READ,
    ],
  },
  {
    code: "HIRING_MANAGER",
    name: "Hiring Manager",
    description: "Reviews candidates, submits interview feedback, and approves offers.",
    permissions: [
      PERMISSIONS.SELF_READ,
      PERMISSIONS.RECRUITMENT_READ,
      PERMISSIONS.RECRUITMENT_WRITE,
      PERMISSIONS.ORG_READ,
    ],
  },
  {
    code: "MANAGER",
    name: "Manager",
    description: "Manages direct reports, team attendance, leave approvals, and reviews.",
    permissions: [
      PERMISSIONS.SELF_READ,
      PERMISSIONS.SELF_WRITE,
      PERMISSIONS.EMPLOYEES_READ,
      PERMISSIONS.ORG_READ,
      PERMISSIONS.ATTENDANCE_READ,
      PERMISSIONS.ATTENDANCE_APPROVE,
      PERMISSIONS.LEAVE_READ,
      PERMISSIONS.LEAVE_APPLY,
      PERMISSIONS.LEAVE_APPROVE,
      PERMISSIONS.PERFORMANCE_READ,
      PERMISSIONS.PERFORMANCE_WRITE,
      PERMISSIONS.EXPENSES_READ,
      PERMISSIONS.EXPENSES_SUBMIT,
      PERMISSIONS.EXPENSES_APPROVE,
      PERMISSIONS.ENGAGEMENT_READ,
      PERMISSIONS.HELPDESK_READ,
      PERMISSIONS.HELPDESK_WRITE,
    ],
  },
  {
    code: "EMPLOYEE",
    name: "Employee",
    description: "Standard employee self-service access.",
    permissions: [
      PERMISSIONS.SELF_READ,
      PERMISSIONS.SELF_WRITE,
      PERMISSIONS.ORG_READ,
      PERMISSIONS.ATTENDANCE_READ,
      PERMISSIONS.ATTENDANCE_WRITE,
      PERMISSIONS.LEAVE_READ,
      PERMISSIONS.LEAVE_APPLY,
      PERMISSIONS.PAYROLL_READ,
      PERMISSIONS.PERFORMANCE_READ,
      PERMISSIONS.LEARNING_READ,
      PERMISSIONS.EXPENSES_READ,
      PERMISSIONS.EXPENSES_SUBMIT,
      PERMISSIONS.ASSETS_READ,
      PERMISSIONS.DOCUMENTS_READ,
      PERMISSIONS.ENGAGEMENT_READ,
      PERMISSIONS.HELPDESK_READ,
      PERMISSIONS.HELPDESK_WRITE,
    ],
  },
  {
    code: "LEADERSHIP",
    name: "Leadership",
    description: "Executive headcount, cost, turnover, and organizational analytics.",
    permissions: [
      PERMISSIONS.SELF_READ,
      PERMISSIONS.EMPLOYEES_READ,
      PERMISSIONS.ORG_READ,
      PERMISSIONS.REPORTS_READ,
      PERMISSIONS.PERFORMANCE_READ,
      PERMISSIONS.ENGAGEMENT_READ,
    ],
  },
  {
    code: "AUDITOR",
    name: "Auditor",
    description: "Read-only compliance, audit log, and payroll verification access.",
    permissions: [
      PERMISSIONS.EMPLOYEES_READ,
      PERMISSIONS.ORG_READ,
      PERMISSIONS.PAYROLL_READ,
      PERMISSIONS.REPORTS_READ,
      PERMISSIONS.AUDIT_READ,
    ],
  },
  {
    code: "IT_ASSET_ADMIN",
    name: "IT / Asset Admin",
    description: "Manages IT asset inventory, provisioning, and offboarding returns.",
    permissions: [
      PERMISSIONS.SELF_READ,
      PERMISSIONS.EMPLOYEES_READ,
      PERMISSIONS.ONBOARDING_READ,
      PERMISSIONS.ONBOARDING_WRITE,
      PERMISSIONS.ASSETS_READ,
      PERMISSIONS.ASSETS_WRITE,
      PERMISSIONS.HELPDESK_READ,
      PERMISSIONS.HELPDESK_WRITE,
    ],
  },
];
