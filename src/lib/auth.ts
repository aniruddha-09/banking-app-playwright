import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { DEMO_USER, SESSION_COOKIE, SESSION_TTL_MS } from "./constants";
import type { SessionUser } from "./types";

type SessionPayload = {
  userId: string;
  exp: number;
};

function sessionSecret(): string {
  return process.env.SESSION_SECRET ?? "banking-app-demo-session-secret";
}

export function createSessionToken(userId: string, now = Date.now()): string {
  const payload = Buffer.from(
    JSON.stringify({ userId, exp: now + SESSION_TTL_MS } satisfies SessionPayload),
  ).toString("base64url");
  const signature = createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifySessionToken(token: string, now = Date.now()): SessionPayload | null {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) {
    return null;
  }

  const expected = createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as SessionPayload;
    if (typeof parsed.userId !== "string" || typeof parsed.exp !== "number" || parsed.exp <= now) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function authenticate(email: string, password: string): SessionUser | null {
  if (email.trim().toLowerCase() !== DEMO_USER.email || password !== DEMO_USER.password) {
    return null;
  }
  return { id: DEMO_USER.id, email: DEMO_USER.email, name: DEMO_USER.name };
}

export function getUserById(userId: string): SessionUser | null {
  if (userId !== DEMO_USER.id) {
    return null;
  }
  return { id: DEMO_USER.id, email: DEMO_USER.email, name: DEMO_USER.name };
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }
  const payload = verifySessionToken(token);
  if (!payload) {
    return null;
  }
  return getUserById(payload.userId);
}

export function cookieSecure(): boolean {
  return process.env.NODE_ENV === "production" && process.env.ENABLE_TEST_RESET !== "true";
}
