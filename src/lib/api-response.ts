import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthorizationError } from "@/modules/rbac/guard";

export function apiError(err: unknown): NextResponse {
  if (err instanceof AuthorizationError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  if (err instanceof ZodError) {
    return NextResponse.json(
      { error: "Validation failed", details: err.flatten().fieldErrors },
      { status: 400 }
    );
  }
  console.error("[API_ERROR]", err);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
