import { NextResponse } from "next/server";

/**
 * POST /api/auth/logout
 * Clears the session cookie.
 */
export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete("pepecash_session");
  return response;
}
