import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { createShiftForSession } from "@/modules/attendance/service";

const createShiftSchema = z.object({
  name: z.string().min(2).max(80),
  code: z.string().min(2).max(20),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  graceMinutes: z.number().int().min(0).max(120),
  weeklyOffDays: z.string().min(3).max(40),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requirePermission(PERMISSIONS.ATTENDANCE_APPROVE);
    const body = createShiftSchema.parse(await req.json());
    const shift = await createShiftForSession(session, body);
    return NextResponse.json({ shift }, { status: 201 });
  } catch (err) {
    return apiError(err);
  }
}
