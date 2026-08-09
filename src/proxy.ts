import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth-edge";

/**
 * Redirects only. This is a convenience layer so signed-out visitors land on
 * the login page instead of an error — it is NOT the authorization boundary.
 * Every action and page re-checks the session against the database, because a
 * cookie alone can't prove the account still exists or is still an admin.
 */

const CUSTOMER_PREFIXES = ["/account", "/checkout"];
const ADMIN_PREFIX = "/admin";
/** Pages a signed-in user has no reason to see. */
const GUEST_ONLY = ["/login", "/register", "/forgot-password"];

export default async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const needsCustomer = CUSTOMER_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix),
  );
  const needsAdmin = pathname.startsWith(ADMIN_PREFIX);

  if ((needsCustomer || needsAdmin) && !session) {
    const loginUrl = new URL("/login", request.url);
    // Send them back where they were headed once they've signed in
    loginUrl.searchParams.set("next", pathname + search);
    return NextResponse.redirect(loginUrl);
  }

  // Role is NOT enforced here. A rewrite from middleware would return HTTP 200
  // for a page that should be 404, and the cookie's `role` claim is stale the
  // moment an admin is demoted. The admin layout calls `requireAdmin()` against
  // the database and throws a real `notFound()` — that is the actual boundary.

  if (session && GUEST_ONLY.includes(pathname)) {
    return NextResponse.redirect(
      new URL(session.role === "admin" ? "/admin" : "/account", request.url),
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/account/:path*",
    "/checkout/:path*",
    "/admin/:path*",
    "/login",
    "/register",
    "/forgot-password",
  ],
};
