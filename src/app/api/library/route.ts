import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

/**
 * GET /api/library
 * Returns all purchases for the current session user.
 */
export async function GET(request: NextRequest) {
  const sessionCookie = request.cookies.get("pepecash_session");
  if (!sessionCookie?.value) {
    return NextResponse.json(
      { error: "Not authenticated" },
      { status: 401 }
    );
  }

  let session: { address: string };
  try {
    session = JSON.parse(
      Buffer.from(sessionCookie.value, "base64").toString("utf-8")
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid session" },
      { status: 401 }
    );
  }

  const purchases = await prisma.purchase.findMany({
    where: { address: session.address },
    orderBy: { completedAt: "desc" },
  });

  return NextResponse.json({
    purchases: purchases.map((p: { id: string; trackIds: string; completedAt: Date }) => ({
      id: p.id,
      trackIds: JSON.parse(p.trackIds),
      completedAt: p.completedAt.toISOString(),
    })),
  });
}
