import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { loginPath, safeReturnTo } from "@/lib/returnTo";

/**
 * Sends visitors (no stored credentials) to the login page before a protected route renders.
 * This only improves the experience: whether the credentials are valid, and the role checks,
 * are done by the guards in `src/lib/guards.ts`, and the backend enforces everything anyway.
 *
 * (Next.js 16 renamed the `middleware` file convention to `proxy`.)
 */
export function proxy(request: NextRequest) {
    if (request.cookies.get("MYAPP_AUTH")?.value) {
        return NextResponse.next();
    }

    const { pathname, search } = request.nextUrl;
    // returnTo only ever carries a relative path of this site.
    const returnTo = safeReturnTo(pathname + search);
    return NextResponse.redirect(new URL(returnTo ? loginPath(returnTo) : "/login", request.url));
}

// Student-only routes and the administration area. `:path*` also matches the bare prefix (`/me`).
export const config = {
    matcher: [
        "/tests/:id/take",
        "/me/:path*",
        "/my-tests/:path*",
        "/reports/new",
        "/admin/:path*",
    ],
};
