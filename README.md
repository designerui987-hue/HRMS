# VetanOS HRMS — Enterprise India-First People & Payroll Platform

VetanOS is a multi-tenant, role-based, India-first Human Resource Management System (HRMS) built with Next.js App Router, TypeScript, Tailwind CSS v4, `shadcn/ui` (Base UI), and Prisma ORM.

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   ```

3. **Push schema & seed multi-tenant demo data**
   ```bash
   npm run db:push
   npm run db:seed
   ```

4. **Run the application**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Demo Login Credentials

All seeded accounts use the demo password: **`VetanOS@2026`** (also available via one-click quick sign-in on `/login`).

| Role | Email | Tenant |
|---|---|---|
| Platform Super Admin | `superadmin@vetanos.in` | Meridian Cloud Systems |
| Tenant Admin | `admin@meridiancloud.in` | Meridian Cloud Systems |
| HR Admin | `hr@meridiancloud.in` | Meridian Cloud Systems |
| Payroll Admin | `payroll@meridiancloud.in` | Meridian Cloud Systems |
| Payroll Reviewer | `reviewer@meridiancloud.in` | Meridian Cloud Systems |
| Manager | `manager@meridiancloud.in` | Meridian Cloud Systems |
| Employee | `employee@meridiancloud.in` | Meridian Cloud Systems |
| Tenant 2 HR Admin | `hr@apexfintech.in` | Apex FinTech Solutions (Isolated) |

## Verification Commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Documentation
- [Architecture Assessment & System Design](docs/ARCHITECTURE.md)
- [Implementation Roadmap](docs/ROADMAP.md)
