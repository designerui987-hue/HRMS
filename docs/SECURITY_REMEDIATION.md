# Security Remediation Summary

| Finding | Severity | File(s) Remediated | Verification |
|---|---|---|---|
| Org-wide payroll run detail & bank exposure to `EMPLOYEE` | Critical | `src/modules/payroll/service.ts` | `security-audit.test.ts` |
| Concurrent leave balance underflow | High | `src/modules/leave/service.ts` | `security-audit.test.ts` |
| Duplicate leave/attendance approvals & manager scope | High | `src/modules/leave/service.ts`, `src/modules/attendance/service.ts` | `security-audit.test.ts`, `attendance.test.ts` |
| Payroll lock maker-checker & duplicate period runs | High | `src/modules/payroll/service.ts` | `security-audit.test.ts`, `payroll.test.ts` |
| Login brute-force protection | Medium | `src/lib/rate-limit.ts`, `src/app/api/v1/auth/login/route.ts` | `security-audit.test.ts` |
| Sensitive employee & payroll read audit logging | Medium | `src/modules/employees/service.ts`, `src/modules/payroll/service.ts` | `core-hr.test.ts`, `payroll.test.ts` |

## Remaining Operational Hardening for Production
1. Replace in-memory `checkRateLimit` in `src/lib/rate-limit.ts` with Redis-backed rate limiting for multi-instance deployments.
2. Enforce MFA (`User.mfaEnabled`) challenge verification for `PLATFORM_SUPER_ADMIN`, `PAYROLL_ADMIN`, `PAYROLL_REVIEWER`, and `FINANCE` roles.
3. Configure PostgreSQL with Row-Level Security (RLS) or dedicated connection-scoped tenant guards alongside `assertTenantScope`.
