import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { transitionEmployeeLifecycle } from "@/modules/employees/service";

const lifecycleSchema = z.object({
  eventType: z.enum([
    "CONFIRMATION",
    "PROMOTION",
    "TRANSFER",
    "COMPENSATION_REVISION",
    "NOTICE",
    "EXIT",
  ]),
  effectiveDate: z.string().transform((v) => new Date(v)),
  designation: z.string().max(120).optional(),
  departmentId: z.string().nullable().optional(),
  locationId: z.string().nullable().optional(),
  annualCtcInr: z.number().int().min(0).optional(),
  notes: z.string().max(500).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requirePermission(PERMISSIONS.EMPLOYEES_WRITE);
    const { id } = await context.params;
    const body = lifecycleSchema.parse(await req.json());

    if (body.eventType === "EXIT") {
      await requirePermission(PERMISSIONS.EMPLOYEES_DEACTIVATE);
    }

    const result = await transitionEmployeeLifecycle(session, id, body);
    if (!result) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return apiError(err);
  }
}
