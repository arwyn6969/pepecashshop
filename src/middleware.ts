import { NextRequest, NextResponse } from "next/server";

/**
 * Middleware to protect /library and /api/library routes.
 * Redirects unauthenticated users to the home page.
 */
export function middleware(request: NextRequest) {
  const session = request.cookies.get("pepecash_session");

  // Protected routes
  const protectedPaths = ["/library", "/api/library", "/api/download"];
  const isProtected = protectedPaths.some((p) =>
    request.nextUrl.pathname.startsWith(p)
  );

  if (isProtected && !session?.value) {
    // API routes return 401, page routes redirect
    if (request.nextUrl.pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      );
    }
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/library/:path*", "/api/library/:path*", "/api/download/:path*"],
};
