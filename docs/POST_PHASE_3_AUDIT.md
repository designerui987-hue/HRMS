# Post-Phase-3 Engineering, Security, Payroll & UX Audit

**Date**: 2026-12-10  
**Scope**: Phase 1 (Foundation), Phase 2 (Core HR), Phase 3 (Time & Attendance, Leave, India-First Payroll)

## 1. Executive Summary
A code-level, authorization, concurrency, and payroll safety audit was conducted across all authentication, RBAC, employee, attendance, leave, and payroll modules. Critical and high-severity authorization and concurrency gaps identified during the audit were remediated and covered by automated Vitest tests.

## 2. Findings by Severity

### Critical
1. **Over-permissive Payroll Run Detail Endpoint (`GET /api/v1/payroll/runs/[id]`) — REMEDIATED**
   - *Before*: Checked only `PAYROLL_READ` (which `EMPLOYEE` holds for `My Payslips`), allowing an authenticated employee to inspect organization-wide payroll runs, coworker salaries, and unmasked `bankAccountNo` / `ifscCode`.
   - *Fix*: Restricted `getPayrollRunDetailForSession` to callers with `PAYROLL_RUN`, `PAYROLL_APPROVE`, `PAYROLL_DISBURSE`, or `AUDIT_READ`, and masked `bankAccountNo` unless `PAYROLL_DISBURSE` or `EMPLOYEES_READ_SENSITIVE` is held.

### High
2. **Concurrent Leave Balance Underflow (`applyLeaveForSession`) — REMEDIATED**
   - *Before*: Available balance was checked outside `db.$transaction`, allowing concurrent requests to over-reserve `pending` days.
   - *Fix*: Moved balance lookup and availability validation inside `db.$transaction` with atomic conditional claim on approval/cancellation.
3. **Duplicate Leave & Attendance Approvals + Missing Manager Scope — REMEDIATED**
   - *Before*: `approveRegularizationForSession` did not block self-approval or non-pending records; `MANAGER` approval scope was tenant-wide instead of direct-report scoped.
   - *Fix*: Enforced self-approval rejection, atomic `status: "PENDING"` / `"REGULARIZATION_PENDING"` claims, and `employee.managerId === session.employeeId` scoping for managers without org-wide HR permissions.
4. **Payroll Lock Maker-Checker & Duplicate Period Runs — REMEDIATED**
   - *Before*: `LOCK` transition did not enforce `assertMakerChecker`; multiple finalized runs could be created for the same legal entity and period.
   - *Fix*: Enforced `assertMakerChecker` on `LOCK` and blocked duplicate runs when an `APPROVED`, `LOCKED`, or `PAID` run already exists.

### Medium
5. **Login Rate Limiting — REMEDIATED**
   - Added sliding-window rate limiting (`checkRateLimit`, 10 attempts/60s per IP+email) on `POST /api/v1/auth/login` returning `429`. (In-memory for single-node dev; back with Redis in multi-instance prod.)
6. **Sensitive Read Audit Trail — REMEDIATED**
   - Added `EMPLOYEE_VIEW_SENSITIVE` and `PAYROLL_RUN_VIEW` audit log events.
7. **Automated Browser E2E Coverage — OPEN**
   - `chrome_devtools` MCP server was unavailable in this environment; UI/UX flows should be verified in a live browser before production release.

### Low
8. **PostgreSQL Migration Path — DOCUMENTED**
   - Local dev uses SQLite (`file:./dev.db`); production PostgreSQL requires updating `prisma/schema.prisma` datasource provider to `postgresql` and running `prisma migrate deploy` (avoiding SQLite/Postgres implicit type drift).
