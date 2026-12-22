import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return jsonError(401, "Authentication required.", "UNAUTHENTICATED");
  }
  return NextResponse.json({ user });
}
