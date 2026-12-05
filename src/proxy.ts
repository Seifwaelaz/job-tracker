import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic redirect based only on cookie presence (no DB call: Proxy runs on
 * every request, including prefetches). The real check happens in `requireUser()`
 * next to the data, so a forged cookie gets no further than this redirect.
 *
 * We deliberately don't redirect signed-in users away from /login here: a stale
 * cookie would bounce between /login and /dashboard forever. The auth pages do
 * that check against the database instead.
 */
const PROTECTED_PREFIXES = ["/dashboard", "/applications"];

export default function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (!req.cookies.has("session") && PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))) {
    const url = new URL("/login", req.nextUrl);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
