import { NextResponse } from "next/server";
import { getSessionUser } from "./auth";
import { applyChaos } from "./chaos";
import { StoreError } from "./store";
import type { SessionUser } from "./types";

export function jsonError(status: number, error: string, code?: string, extras?: Record<string, unknown>) {
  return NextResponse.json({ error, code, ...extras }, { status });
}

export async function requireApiUser(): Promise<SessionUser | NextResponse> {
  const user = await getSessionUser();
  if (!user) {
    return jsonError(401, "Authentication required.", "UNAUTHENTICATED");
  }
  return user;
}

export function isErrorResponse(value: SessionUser | NextResponse): value is NextResponse {
  return value instanceof NextResponse;
}

export function handleStoreError(error: unknown) {
  if (error instanceof StoreError) {
    return jsonError(error.status, error.message, error.code, error.extras);
  }
  console.error(error);
  return jsonError(500, "Unexpected server error.", "INTERNAL_ERROR");
}

export async function withChaos(request: Request): Promise<Response | null> {
  return applyChaos(request);
}
