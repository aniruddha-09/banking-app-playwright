import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/constants";

const PROTECTED_PREFIXES = ["/dashboard", "/transfers", "/transactions", "/cards", "/risk"];

function redirectTo(request: NextRequest, pathname: string, search = "") {
  return NextResponse.redirect(new URL(`${pathname}${search}`, request.url));
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);
  const isProtected = pathname === "/" || PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  if (isProtected && !hasSession) {
    const next = pathname === "/" ? "/dashboard" : pathname;
    return redirectTo(request, "/login", `?next=${encodeURIComponent(next)}`);
  }

  if (pathname === "/login" && hasSession) {
    return redirectTo(request, "/dashboard");
  }

  if (pathname === "/" && hasSession) {
    return redirectTo(request, "/dashboard");
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/dashboard/:path*",
    "/transfers/:path*",
    "/transactions/:path*",
    "/cards/:path*",
    "/risk/:path*",
  ],
};
