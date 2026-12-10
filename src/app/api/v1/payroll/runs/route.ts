import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { createPayrollRunForSession } from "@/modules/payroll/service";

const createRunSchema = z.object({
  legalEntityId: z.string().min(1),
  periodId: z.string().min(1),
  structureId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requirePermission(PERMISSIONS.PAYROLL_RUN);
    const body = createRunSchema.parse(await req.json());
    const run = await createPayrollRunForSession(session, body);
    return NextResponse.json({ run }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message.includes("No active employees")) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return apiError(err);
  }
}
