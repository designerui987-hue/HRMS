# VetanOS HRMS — UI/UX Redesign Summary

## Design System & Tokens
- **Restrained Enterprise SaaS Aesthetic**: Clean white/neutral surfaces, charcoal typography, 1px subtle borders, `0.375rem` radius, restrained indigo/blue primary accent (`oklch(0.45 0.16 258)`), light/dark theme parity, and `prefers-reduced-motion` accessibility support in `src/app/globals.css`.

## Application Shell (`src/components/layout/app-shell.tsx`)
- Grouped permission-aware sidebar with collapsed icon mode and `VetanOS HRMS` branding.
- Top header with breadcrumbs, `⌘K` Command Palette (navigation + quick actions), Legal Entity Switcher (showing active entity code and PT State), live Notification Center dropdown, Help Desk shortcut, Light/Dark theme toggle, and User Profile menu.

## Shared Reusable UI Kit (`src/components/shared/`)
- `PageHeader` — Standardized title, role/phase badge, subtitle, and right-aligned contextual actions.
- `KpiCard` — Tabular-nums metric card with optional deep-link action.
- `StatusBadge` — Uniform semantic status pill across People, Attendance, Leave, Payroll, and Platform Console.
- `DepartmentChart` — Recharts bar chart visualizing real tenant department headcounts.

## Role-Specific Dashboard (`src/app/(app)/dashboard/page.tsx`)
- Personalized IST greeting, permission-gated KPIs (Active Workforce, Checked In Today, Pending Leave Approvals, Net Payroll, My Leave Balance, Today's Attendance), Department Distribution chart, role-scoped Quick Actions, Action Center tables, Notifications, and Audit Trail.
