import { db } from "@/lib/db";
import type { AuthenticatedSession } from "@/modules/auth/session";
import { writeAuditLog } from "@/modules/audit/logger";
import {
  AuthorizationError,
  assertMakerChecker,
  hasPermission,
} from "@/modules/rbac/guard";
import { maskBankAccount } from "@/modules/rbac/masking";
import { PERMISSIONS } from "@/modules/rbac/permissions";

export interface PayrollCalculationInput {
  annualCtcInr: number;
  basicPct: number;
  hraPct: number;
  pfApplicable: boolean;
  ptApplicable: boolean;
}

/**
 * Pure configurable demo payroll calculator.
 * Uses effective-dated SalaryStructure percentages; marked `isDemoCalc` so
 * qualified payroll/compliance specialists validate statutory rules before production use.
 */
export function calculateMonthlyPayslip(input: PayrollCalculationInput) {
  const grossInr = Math.round(input.annualCtcInr / 12);
  const basicInr = Math.round((grossInr * input.basicPct) / 100);
  const hraInr = Math.round((basicInr * input.hraPct) / 100);
  const specialInr = Math.max(0, grossInr - basicInr - hraInr);

  // Configurable demo statutory placeholders (validated by payroll specialist in prod)
  const pfEmployee = input.pfApplicable
    ? Math.min(1800, Math.round(basicInr * 0.12))
    : 0;
  const ptInr = input.ptApplicable && grossInr >= 15000 ? 200 : 0;
  const tdsInr = grossInr > 100000 ? Math.round((grossInr - 100000) * 0.1) : 0;

  const totalDeductions = pfEmployee + ptInr + tdsInr;
  const netPayInr = Math.max(0, grossInr - totalDeductions);

  return {
    basicInr,
    hraInr,
    specialInr,
    grossInr,
    pfEmployee,
    ptInr,
    tdsInr,
    netPayInr,
  };
}

export async function getPayrollOverviewForSession(session: AuthenticatedSession) {
  const canRun = hasPermission(session, PERMISSIONS.PAYROLL_RUN);
  const canApprove = hasPermission(session, PERMISSIONS.PAYROLL_APPROVE);
  const canDisburse = hasPermission(session, PERMISSIONS.PAYROLL_DISBURSE);
  const isPayrollStaff = canRun || canApprove || canDisburse;

  const [runs, periods, structures, legalEntities, myPayslips] = await Promise.all([
    isPayrollStaff
      ? db.payrollRun.findMany({
          where: { tenantId: session.tenantId },
          include: {
            period: true,
            legalEntity: { select: { id: true, name: true, code: true, ptState: true } },
            _count: { select: { payslips: true } },
          },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
    isPayrollStaff
      ? db.payrollPeriod.findMany({
          where: { tenantId: session.tenantId },
          orderBy: [{ year: "desc" }, { month: "desc" }],
        })
      : Promise.resolve([]),
    isPayrollStaff
      ? db.salaryStructure.findMany({
          where: { tenantId: session.tenantId },
          orderBy: [{ code: "asc" }, { version: "desc" }],
        })
      : Promise.resolve([]),
    isPayrollStaff
      ? db.legalEntity.findMany({
          where: { tenantId: session.tenantId },
          select: { id: true, name: true, code: true, ptState: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
    session.employeeId
      ? db.payslip.findMany({
          where: {
            tenantId: session.tenantId,
            employeeId: session.employeeId,
          },
          include: {
            payrollRun: {
              include: {
                period: { select: { label: true, year: true, month: true } },
                legalEntity: { select: { name: true, code: true } },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
  ]);

  return {
    runs,
    periods,
    structures,
    legalEntities,
    myPayslips,
    canRun,
    canApprove,
    canDisburse,
    isPayrollStaff,
  };
}

export async function createPayrollRunForSession(
  session: AuthenticatedSession,
  input: {
    legalEntityId: string;
    periodId: string;
    structureId: string;
  }
) {
  const [legalEntity, period, structure] = await Promise.all([
    db.legalEntity.findFirst({
      where: { id: input.legalEntityId, tenantId: session.tenantId },
    }),
    db.payrollPeriod.findFirst({
      where: { id: input.periodId, tenantId: session.tenantId },
    }),
    db.salaryStructure.findFirst({
      where: { id: input.structureId, tenantId: session.tenantId },
    }),
  ]);

  if (!legalEntity || !period || !structure) {
    throw new Error("Invalid legal entity, payroll period, or salary structure");
  }

  const existingFinalized = await db.payrollRun.findFirst({
    where: {
      tenantId: session.tenantId,
      legalEntityId: legalEntity.id,
      periodId: period.id,
      status: { in: ["APPROVED", "LOCKED", "PAID"] },
    },
    select: { id: true, status: true },
  });
  if (existingFinalized) {
    throw new Error(
      `A ${existingFinalized.status} payroll run already exists for ${legalEntity.code} in ${period.label}`
    );
  }

  const employees = await db.employee.findMany({
    where: {
      tenantId: session.tenantId,
      legalEntityId: legalEntity.id,
      deletedAt: null,
      status: { in: ["ACTIVE", "PROBATION", "NOTICE"] },
    },
    orderBy: { employeeCode: "asc" },
  });

  if (employees.length === 0) {
    throw new Error("No active employees found in the selected legal entity");
  }

  const run = await db.$transaction(async (tx) => {
    let totalGrossInr = 0;
    let totalDedInr = 0;
    let totalNetInr = 0;

    const createdRun = await tx.payrollRun.create({
      data: {
        tenantId: session.tenantId,
        legalEntityId: legalEntity.id,
        periodId: period.id,
        status: "PENDING_APPROVAL",
        createdById: session.userId,
        employeeCount: employees.length,
      },
    });

    for (const emp of employees) {
      const calc = calculateMonthlyPayslip({
        annualCtcInr: emp.annualCtcInr,
        basicPct: structure.basicPct,
        hraPct: structure.hraPct,
        pfApplicable: structure.pfApplicable,
        ptApplicable: structure.ptApplicable,
      });

      totalGrossInr += calc.grossInr;
      totalDedInr += calc.pfEmployee + calc.ptInr + calc.tdsInr;
      totalNetInr += calc.netPayInr;

      await tx.payslip.create({
        data: {
          tenantId: session.tenantId,
          payrollRunId: createdRun.id,
          employeeId: emp.id,
          basicInr: calc.basicInr,
          hraInr: calc.hraInr,
          specialInr: calc.specialInr,
          grossInr: calc.grossInr,
          pfEmployee: calc.pfEmployee,
          ptInr: calc.ptInr,
          tdsInr: calc.tdsInr,
          netPayInr: calc.netPayInr,
          isDemoCalc: true,
        },
      });
    }

    return tx.payrollRun.update({
      where: { id: createdRun.id },
      data: {
        totalGrossInr,
        totalDedInr,
        totalNetInr,
      },
    });
  });

  await writeAuditLog({
    tenantId: session.tenantId,
    actorId: session.userId,
    action: "PAYROLL_RUN_CREATE",
    entityType: "PayrollRun",
    entityId: run.id,
    metadata: {
      period: period.label,
      legalEntity: legalEntity.code,
      employeeCount: run.employeeCount,
      totalNetInr: run.totalNetInr,
    },
  });

  return run;
}

export async function getPayrollRunDetailForSession(
  session: AuthenticatedSession,
  runId: string
) {
  const canInspectRuns =
    hasPermission(session, PERMISSIONS.PAYROLL_RUN) ||
    hasPermission(session, PERMISSIONS.PAYROLL_APPROVE) ||
    hasPermission(session, PERMISSIONS.PAYROLL_DISBURSE) ||
    hasPermission(session, PERMISSIONS.AUDIT_READ);

  if (!canInspectRuns) {
    throw new AuthorizationError(
      "Insufficient permission to inspect organization payroll runs",
      403
    );
  }

  const run = await db.payrollRun.findFirst({
    where: { id: runId, tenantId: session.tenantId },
    include: {
      period: true,
      legalEntity: { select: { id: true, name: true, code: true, ptState: true } },
      payslips: {
        include: {
          employee: {
            select: {
              id: true,
              employeeCode: true,
              firstName: true,
              lastName: true,
              designation: true,
              bankName: true,
              bankAccountNo: true,
              ifscCode: true,
            },
          },
        },
        orderBy: { employee: { employeeCode: "asc" } },
      },
    },
  });

  if (!run) return null;

  const canReadBank =
    hasPermission(session, PERMISSIONS.PAYROLL_DISBURSE) ||
    hasPermission(session, PERMISSIONS.EMPLOYEES_READ_SENSITIVE);

  await writeAuditLog({
    tenantId: session.tenantId,
    actorId: session.userId,
    action: "PAYROLL_RUN_VIEW",
    entityType: "PayrollRun",
    entityId: run.id,
    metadata: { bankUnmasked: canReadBank },
  });

  return {
    ...run,
    payslips: run.payslips.map((p) => ({
      ...p,
      employee: {
        ...p.employee,
        bankAccountNo: canReadBank
          ? p.employee.bankAccountNo
          : maskBankAccount(p.employee.bankAccountNo),
      },
    })),
  };
}

export async function approvePayrollRunForSession(
  session: AuthenticatedSession,
  runId: string,
  decision: "APPROVED" | "REJECTED"
) {
  const run = await db.payrollRun.findFirst({
    where: { id: runId, tenantId: session.tenantId },
  });
  if (!run) return null;
  if (run.status !== "PENDING_APPROVAL") {
    throw new Error(`Payroll run cannot be reviewed from status ${run.status}`);
  }

  assertMakerChecker(run.createdById, session.userId);

  const updated = await db.payrollRun.update({
    where: { id: run.id },
    data: {
      status: decision === "APPROVED" ? "APPROVED" : "DRAFT",
      approvedById: decision === "APPROVED" ? session.userId : null,
      approvedAt: decision === "APPROVED" ? new Date() : null,
    },
  });

  await writeAuditLog({
    tenantId: session.tenantId,
    actorId: session.userId,
    action: `PAYROLL_RUN_${decision}`,
    entityType: "PayrollRun",
    entityId: run.id,
  });

  return updated;
}

export async function transitionPayrollRunForSession(
  session: AuthenticatedSession,
  runId: string,
  action: "LOCK" | "DISBURSE"
) {
  const run = await db.payrollRun.findFirst({
    where: { id: runId, tenantId: session.tenantId },
  });
  if (!run) return null;

  if (action === "LOCK") {
    if (run.status !== "APPROVED") {
      throw new Error("Only APPROVED payroll runs can be locked");
    }
    assertMakerChecker(run.createdById, session.userId);
    const updated = await db.payrollRun.update({
      where: { id: run.id },
      data: { status: "LOCKED", lockedAt: new Date() },
    });
    await writeAuditLog({
      tenantId: session.tenantId,
      actorId: session.userId,
      action: "PAYROLL_RUN_LOCK",
      entityType: "PayrollRun",
      entityId: run.id,
    });
    return updated;
  }

  if (run.status !== "LOCKED") {
    throw new Error("Only LOCKED payroll runs can be marked as PAID");
  }
  const updated = await db.payrollRun.update({
    where: { id: run.id },
    data: { status: "PAID" },
  });
  await writeAuditLog({
    tenantId: session.tenantId,
    actorId: session.userId,
    action: "PAYROLL_RUN_DISBURSE",
    entityType: "PayrollRun",
    entityId: run.id,
  });
  return updated;
}

export async function createSalaryStructureForSession(
  session: AuthenticatedSession,
  input: {
    name: string;
    code: string;
    basicPct: number;
    hraPct: number;
    pfApplicable: boolean;
    esiApplicable: boolean;
    ptApplicable: boolean;
    effectiveFrom: Date;
  }
) {
  const latest = await db.salaryStructure.findFirst({
    where: { tenantId: session.tenantId, code: input.code.toUpperCase() },
    orderBy: { version: "desc" },
  });
  const nextVersion = (latest?.version ?? 0) + 1;

  const created = await db.salaryStructure.create({
    data: {
      tenantId: session.tenantId,
      name: input.name,
      code: input.code.toUpperCase(),
      basicPct: input.basicPct,
      hraPct: input.hraPct,
      pfApplicable: input.pfApplicable,
      esiApplicable: input.esiApplicable,
      ptApplicable: input.ptApplicable,
      effectiveFrom: input.effectiveFrom,
      version: nextVersion,
      isDemoDefaults: true,
    },
  });

  await writeAuditLog({
    tenantId: session.tenantId,
    actorId: session.userId,
    action: "SALARY_STRUCTURE_CREATE",
    entityType: "SalaryStructure",
    entityId: created.id,
    metadata: { code: created.code, version: created.version },
  });

  return created;
}
