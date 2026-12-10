# Implementation Roadmap

## Phase 1 — Foundation (Current)
- [x] Repository baseline assessment & skill setup
- [x] Design system tokens (light/dark, semantic status tokens, Base UI `nova`)
- [ ] Multi-tenant Prisma schema (`Tenant`, `Organization`, `LegalEntity`, `BusinessUnit`, `Department`, `Location`, `User`, `Session`, `Role`, `Permission`, `Employee`, `AuditLog`)
- [ ] Authentication (`scrypt` password hashing, DB sessions, HTTP-only cookies, org/legal-entity switcher)
- [ ] Backend RBAC + tenant-isolation guards + sensitive field masking
- [ ] Enterprise shell (collapsible sidebar, top bar, command palette, breadcrumbs, theme toggle, responsive mobile drawer)
- [ ] Role-aware dashboards (Super Admin, Tenant Admin, HR, Payroll, Manager, Employee)
- [ ] Seed data (2 isolated tenants, multiple legal entities, 14 roles, realistic Indian IT workforce)
- [ ] Unit/integration tests for auth, RBAC, and tenant isolation

## Phase 2 — Core HR (Completed)
- [x] Employee directory with search, department/status filters, and creation modal
- [x] Full employee profiles (`/people/[id]`) with personal, employment, statutory masked fields, and reporting links
- [x] Profile editing (`PATCH /api/v1/employees/[id]`) with RBAC and audit logging
- [x] Employee lifecycle transitions (probation confirmation, promotion, transfer, compensation revision, notice, exit) with chronological timeline
- [x] Interactive organization chart (`/people/org-chart`) with expand/collapse and search highlighting

## Phase 3 — Time, Leave & India-First Payroll (Completed)
- [x] Attendance check-in/check-out (IST), daily register, regularization & approval, and shift schedules (`/attendance`)
- [x] Leave types, balances, transactional apply/cancel, manager approvals, and holiday calendar (`/leave`)
- [x] Configurable India-first payroll engine with versioned salary structures, maker-checker runs, payslips, and bank CSV export (`/payroll`)

## Post-Phase-3 Audit & Hardening (Completed)
- [x] Security, concurrency, RBAC, and payroll safety audit ([POST_PHASE_3_AUDIT.md](POST_PHASE_3_AUDIT.md))
- [x] Remediated payroll run RBAC/bank masking, concurrent leave underflow, manager approval scoping, and login rate limiting ([SECURITY_REMEDIATION.md](SECURITY_REMEDIATION.md))
- [x] Documented versioned effective-dated India payroll engine architecture ([PAYROLL_ENGINE_DESIGN.md](PAYROLL_ENGINE_DESIGN.md))
- [x] Enterprise UI/UX redesign: refined tokens, AppShell notification center & command palette, role-specific dashboard with Recharts, and shared UI kit ([UI_REDESIGN.md](UI_REDESIGN.md))

## Phase 4 — Talent (Next)
- Recruitment / ATS (requisitions, candidates, pipeline, interviews, offers, hire conversion)
- Onboarding checklists & IT/asset provisioning tasks
- Performance management (OKRs, review cycles, self/manager assessments) & L&D

## Phase 5 — Operations
- Expenses & reimbursement approvals
- Assets inventory & assignment/return workflows
- Secure Documents, Employee Engagement, HR Service Desk (SLA tickets), No-code Workflow Automation

## Phase 6 — Intelligence & Enterprise
- Reports & Analytics, Permission-aware AI HR Assistant (with policy citations & human-in-the-loop guardrails), Integrations, Platform Super Admin console
