import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { apiError } from "@/lib/api-response";
import { requireSession } from "@/modules/rbac/guard";

const switchEntitySchema = z.object({
  legalEntityId: z.string().min(1),
});

export async function GET() {
  try {
    const session = await requireSession();
    const legalEntities = await db.legalEntity.findMany({
      where: { tenantId: session.tenantId },
      select: { id: true, name: true, code: true, ptState: true },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({
      session,
      legalEntities,
    });
  } catch (err) {
    return apiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireSession();
    const body = switchEntitySchema.parse(await req.json());

    const entity = await db.legalEntity.findFirst({
      where: { id: body.legalEntityId, tenantId: session.tenantId },
      select: { id: true, name: true },
    });
    if (!entity) {
      return NextResponse.json(
        { error: "Legal entity not found in your organization" },
        { status: 404 }
      );
    }

    await db.session.update({
      where: { id: session.sessionId },
      data: { activeLegalEntityId: entity.id },
    });

    return NextResponse.json({ ok: true, activeLegalEntityId: entity.id });
  } catch (err) {
    return apiError(err);
  }
}
