import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/auth/session
 * Returns the current session data from the cookie.
 */
export async function GET(request: NextRequest) {
  const sessionCookie = request.cookies.get("pepecash_session");

  if (!sessionCookie?.value) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  try {
    const payload = JSON.parse(
      Buffer.from(sessionCookie.value, "base64").toString("utf-8")
    );

    // Check expiry
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) {
      const res = NextResponse.json(
        { authenticated: false, error: "Session expired" },
        { status: 401 }
      );
      res.cookies.delete("pepecash_session");
      return res;
    }

    return NextResponse.json({
      authenticated: true,
      address: payload.address,
      pepecashBalance: payload.pepecashBalance,
    });
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
}
