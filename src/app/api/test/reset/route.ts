import { NextResponse } from "next/server";
import { jsonError } from "@/lib/http";
import { isTestResetEnabled, resetStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST() {
  if (!isTestResetEnabled()) {
    return jsonError(404, "Not found.", "NOT_FOUND");
  }
  resetStore();
  return NextResponse.json({ ok: true });
}
