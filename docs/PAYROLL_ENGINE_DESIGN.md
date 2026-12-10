# India-First Payroll Engine Architecture

## 1. Demo Calculation Boundary
All current calculations (`calculateMonthlyPayslip` in `src/modules/payroll/service.ts`) are explicitly flagged with `isDemoDefaults: true` on `SalaryStructure` and `isDemoCalc: true` on `Payslip`. They are **non-authoritative demo calculations** and must not be used for real statutory filings or bank disbursements without validation by a qualified India payroll/compliance specialist.

## 2. Target Configurable, Versioned, Effective-Dated Rule Architecture
To support multi-state Indian enterprises without hardcoding statutory rates:

1. **Effective-Dated Rule Sets (`StatutoryRuleSet`)**:
   - Versioned per `(tenantId, legalEntityId, ruleType, stateCode, effectiveFrom, effectiveTo)`.
   - Rule types: `EPF`, `ESI`, `PT` (state-specific slabs, e.g. Karnataka, Telangana, Maharashtra), `TDS_NEW_REGIME`, `TDS_OLD_REGIME`, `LWF`, `GRATUITY`.
2. **Formula & Slab Tables**:
   - Store configurable wage ceilings, percentage splits, and slab brackets in database tables rather than application code so Finance/Compliance admins can update rules when government notifications change.
3. **Attendance & Leave Input Snapshot**:
   - Freeze LOP (Loss of Pay) days, approved overtime minutes, and variable pay inputs into a `PayrollInputSnapshot` at run calculation time so subsequent attendance edits do not mutate a locked run.
4. **Maker-Checker & Disbursement Controls**:
   - Strict separation: `PAYROLL_RUN` (Maker) → `PAYROLL_APPROVE` (Checker, `createdById !== approvedById`) → `LOCK` (immutable) → `PAYROLL_DISBURSE` (bank export & settlement).
   - Real bank disbursement must remain gated behind an explicit environment/integration flag and verified SFTP/bank API adapter.
