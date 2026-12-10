import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/rbac/guard";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { submitRegularizationForSession } from "@/modules/attendance/service";

const regularizeSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkInTime: z.string().regex(/^\d{2}:\d{2}$/),
  checkOutTime: z.string().regex(/^\d{2}:\d{2}$/),
  notes: z.string().min(3).max(300),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requirePermission(PERMISSIONS.ATTENDANCE_WRITE);
    const body = regularizeSchema.parse(await req.json());
    const record = await submitRegularizationForSession(session, body);
    return NextResponse.json({ record }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message.includes("must be after")) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return apiError(err);
  }
}
