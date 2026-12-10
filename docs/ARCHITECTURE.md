# Architecture Assessment & System Design

## 1. Repository Baseline & Stack Selection
- **Framework**: Next.js 16.5.1 (App Router, React 19.3.1, TypeScript strict mode)
- **Styling & UI**: Tailwind CSS v4 + `shadcn/ui` (`base-nova` preset, Base UI primitives — zero Radix mixing) + Lucide icons
- **Forms & Validation**: React Hook Form + Zod (`@hookform/resolvers`)
- **Data Grids & Visualization**: TanStack Table (`@tanstack/react-table`) + Recharts
- **ORM & Persistence**: Prisma ORM (`@prisma/client@^6`) with SQLite (`file:./dev.db`) for zero-dependency local development and PostgreSQL-ready relational modeling
- **Testing**: Vitest for unit, RBAC, tenant-isolation, and business-logic integration tests; browser verification via `agent-browser` / Chrome DevTools

## 2. Modular Monolith Architecture
All domain logic lives in deep modules under `src/modules/`, with clean seams between HTTP transport (`src/app/api/v1/`), authorization/tenancy (`src/modules/auth/`, `src/modules/rbac/`), domain logic, and Prisma persistence (`src/lib/db.ts`):

- `src/modules/auth`: Password hashing (`crypto.scryptSync` + `timingSafeEqual`), database-backed session tokens, active tenant/organization context switching, MFA-ready session flags.
- `src/modules/rbac`: Role-based & attribute-scoped permissions (`module:action`), sensitive-field masking (PAN, Aadhaar, bank account, salary), maker-checker enforcement, and backend `requirePermission()` / `assertTenantScope()` guards.
- `src/modules/audit`: Immutable `AuditLog` writer for every sensitive read/write/approval/export.
- `src/modules/org`: Multi-tenant hierarchy (`Tenant` → `Organization` → `LegalEntity` → `BusinessUnit` → `Department` → `Location`).
- `src/modules/employees` (Phase 2): Core HR directory, profiles, lifecycle, reporting hierarchy, org chart.
- `src/modules/attendance` & `src/modules/leave` (Phase 3): Shifts, punches, regularization, leave policies, accruals, approvals.
- `src/modules/payroll` (Phase 3): Configurable versioned India-first statutory rules (PF, ESI, PT, TDS), maker-checker runs, payslips.

## 3. Multi-Tenancy & Security Principles
- **Never trust browser-supplied tenant IDs**: `tenantId` is always derived from the authenticated server-side `Session` record.
- **Database-level scoping**: Every tenant-owned table includes `tenantId` indexed with foreign keys; all queries filter by `session.tenantId` (except Platform Super Admin console routes explicitly authorized for `platform:manage`).
- **Sensitive PII masking**: PAN, Aadhaar, and bank account numbers are masked by default in API responses unless the caller holds `employees:read_sensitive` within the target legal entity.
