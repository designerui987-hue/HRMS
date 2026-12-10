import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { apiError } from "@/lib/api-response";
import { requireSession } from "@/modules/rbac/guard";

const markReadSchema = z.object({
  notificationId: z.string().min(1).optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireSession();
    const body = markReadSchema.parse(await req.json().catch(() => ({})));

    await db.notification.updateMany({
      where: {
        tenantId: session.tenantId,
        userId: session.userId,
        ...(body.notificationId ? { id: body.notificationId } : { isRead: false }),
      },
      data: { isRead: true },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}
