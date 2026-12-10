import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { createSalaryStructureForSession } from "@/modules/payroll/service";

const structureSchema = z.object({
  name: z.string().min(2).max(100),
  code: z.string().min(2).max(24),
  basicPct: z.number().min(10).max(90),
  hraPct: z.number().min(0).max(100),
  pfApplicable: z.boolean(),
  esiApplicable: z.boolean(),
  ptApplicable: z.boolean(),
  effectiveFrom: z.string().transform((v) => new Date(`${v}T00:00:00.000Z`)),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requirePermission(PERMISSIONS.PAYROLL_RUN);
    const body = structureSchema.parse(await req.json());
    const structure = await createSalaryStructureForSession(session, body);
    return NextResponse.json({ structure }, { status: 201 });
  } catch (err) {
    return apiError(err);
  }
}
