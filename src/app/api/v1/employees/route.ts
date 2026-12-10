import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import {
  createEmployeeForSession,
  listEmployeesForSession,
} from "@/modules/employees/service";

const createEmployeeSchema = z.object({
  employeeCode: z.string().min(2).max(24),
  firstName: z.string().min(1).max(80),
  lastName: z.string().min(1).max(80),
  workEmail: z.string().email(),
  phone: z.string().optional(),
  designation: z.string().min(2).max(120),
  grade: z.string().optional(),
  legalEntityId: z.string().min(1),
  departmentId: z.string().optional(),
  locationId: z.string().optional(),
  managerId: z.string().optional(),
  dateOfJoining: z.string().transform((v) => new Date(v)),
  annualCtcInr: z.number().int().min(0),
});

export async function GET(req: NextRequest) {
  try {
    const session = await requirePermission(PERMISSIONS.EMPLOYEES_READ);
    const { searchParams } = req.nextUrl;

    const employees = await listEmployeesForSession(session, {
      search: searchParams.get("search") ?? undefined,
      departmentId: searchParams.get("departmentId") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      legalEntityId: searchParams.get("legalEntityId") ?? undefined,
    });

    return NextResponse.json({ employees, count: employees.length });
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requirePermission(PERMISSIONS.EMPLOYEES_WRITE);
    const body = createEmployeeSchema.parse(await req.json());
    const employee = await createEmployeeForSession(session, body);
    return NextResponse.json({ employee }, { status: 201 });
  } catch (err) {
    return apiError(err);
  }
}
