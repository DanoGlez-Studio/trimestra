import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic auth check: sends visitors without a session cookie to /login
 * before rendering the app. It only looks at the cookie; the real check
 * happens in `getCurrentWorkspace`, which validates the session against the
 * database on every data access. The demo edition needs no login.
 */
export function proxy(request: NextRequest) {
  if (process.env.TRIMESTRA_MODE === "demo" || !process.env.TRIMESTRA_MODE) return NextResponse.next();

  if (!getSessionCookie(request)) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/app/:path*", "/checkout"],
};
