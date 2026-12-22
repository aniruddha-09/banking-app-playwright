import { NextResponse } from "next/server";
import { authenticate, cookieSecure, createSessionToken } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { email?: unknown; password?: unknown };
  } catch {
    return jsonError(400, "Request body must be JSON.", "INVALID_JSON");
  }

  const email = typeof body.email === "string" ? body.email : "";
  const password = typeof body.password === "string" ? body.password : "";
  const user = authenticate(email, password);

  if (!user) {
    return jsonError(401, "Invalid email or password.", "INVALID_CREDENTIALS");
  }

  const response = NextResponse.json({ user });
  response.cookies.set(SESSION_COOKIE, createSessionToken(user.id), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: cookieSecure(),
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
