import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import {
  getEmployeeProfileForSession,
  updateEmployeeForSession,
} from "@/modules/employees/service";

const updateEmployeeSchema = z.object({
  firstName: z.string().min(1).max(80).optional(),
  lastName: z.string().min(1).max(80).optional(),
  personalEmail: z.string().email().nullable().optional(),
  phone: z.string().max(32).nullable().optional(),
  designation: z.string().min(2).max(120).optional(),
  grade: z.string().max(24).nullable().optional(),
  employmentType: z.enum(["FULL_TIME", "CONTRACT", "INTERN"]).optional(),
  legalEntityId: z.string().min(1).optional(),
  businessUnitId: z.string().nullable().optional(),
  departmentId: z.string().nullable().optional(),
  locationId: z.string().nullable().optional(),
  managerId: z.string().nullable().optional(),
  panNumber: z.string().max(16).nullable().optional(),
  aadhaarLast4: z.string().max(4).nullable().optional(),
  uanNumber: z.string().max(16).nullable().optional(),
  bankName: z.string().max(80).nullable().optional(),
  bankAccountNo: z.string().max(32).nullable().optional(),
  ifscCode: z.string().max(16).nullable().optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requirePermission(PERMISSIONS.EMPLOYEES_READ);
    const { id } = await context.params;
    const employee = await getEmployeeProfileForSession(session, id);
    if (!employee) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }
    return NextResponse.json({ employee });
  } catch (err) {
    return apiError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requirePermission(PERMISSIONS.EMPLOYEES_WRITE);
    const { id } = await context.params;
    const body = updateEmployeeSchema.parse(await req.json());
    const updated = await updateEmployeeForSession(session, id, body);
    if (!updated) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }
    return NextResponse.json({ employee: updated });
  } catch (err) {
    return apiError(err);
  }
}
