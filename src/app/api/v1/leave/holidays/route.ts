import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { createHolidayForSession } from "@/modules/leave/service";

const holidaySchema = z.object({
  name: z.string().min(2).max(100),
  date: z.string().transform((v) => new Date(`${v}T00:00:00.000Z`)),
  isOptional: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requirePermission(PERMISSIONS.LEAVE_POLICY_WRITE);
    const body = holidaySchema.parse(await req.json());
    const holiday = await createHolidayForSession(session, body);
    return NextResponse.json({ holiday }, { status: 201 });
  } catch (err) {
    return apiError(err);
  }
}
