import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_INTERNAL_PREFIX, isAdminHost } from "@/lib/hosts";
import { SESSION_COOKIE } from "@/lib/session-cookie";

/**
 * Host-based routing:
 *  - admin host (admin.fezzit.com):  "/x"  → internally rewritten to "/console/x"
 *  - public host (www.fezzit.com):   "/console/*", "/admin/*", "/api/admin/*" → 404
 */
export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  // Use the Host header only (Vercel sets it from the requested domain; x-forwarded-* is not trusted here).
  const host = req.headers.get("host");
  const admin = isAdminHost(host);

  // Shared assets/endpoints served identically on both hosts
  const shared =
    pathname.startsWith("/_next") ||
    pathname.startsWith("/media/") ||
    pathname.startsWith("/brand/") ||
    pathname.startsWith("/models/") ||
    pathname === "/icon.svg" ||
    pathname === "/icon-48.png" ||
    pathname === "/icon-96.png" ||
    pathname === "/icon-192.png" ||
    pathname === "/apple-touch-icon.png" ||
    pathname === "/favicon.ico";

  if (admin) {
    if (shared || pathname.startsWith("/api/")) {
      const res = NextResponse.next();
      res.headers.set("X-Robots-Tag", "noindex, nofollow");
      return res;
    }
    if (pathname === "/robots.txt") {
      return new NextResponse("User-agent: *\nDisallow: /\n", { headers: { "content-type": "text/plain" } });
    }
    // Never double-prefix: /console/... on the admin host should not be reachable either
    if (pathname.startsWith(ADMIN_INTERNAL_PREFIX)) {
      return NextResponse.rewrite(new URL("/__not-found", req.url));
    }
    const hasSession = Boolean(req.cookies.get(SESSION_COOKIE)?.value);
    if (!hasSession && pathname !== "/login") {
      const url = req.nextUrl.clone();
      url.pathname = "/login";
      url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
      return NextResponse.redirect(url);
    }
    const url = req.nextUrl.clone();
    url.pathname = `${ADMIN_INTERNAL_PREFIX}${pathname === "/" ? "" : pathname}`;
    const res = NextResponse.rewrite(url);
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    return res;
  }

  // Public host: the admin portal does not exist here.
  if (
    pathname === ADMIN_INTERNAL_PREFIX ||
    pathname.startsWith(`${ADMIN_INTERNAL_PREFIX}/`) ||
    pathname.startsWith("/api/admin")
  ) {
    return NextResponse.rewrite(new URL("/__not-found", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
