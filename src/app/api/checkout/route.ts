import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  SINGLE_TRACK_PRICE_USD,
  BUNDLE_PRICE_USD,
  INVOICE_EXPIRY_MINUTES,
  generateTrackList,
} from "@/lib/constants";

/**
 * POST /api/checkout
 * Creates a persisted payment invoice for selected tracks or bundle.
 */
export async function POST(request: NextRequest) {
  // Verify session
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

  const body = await request.json();
  const { type, trackIds } = body;

  if (!type || (type === "single" && (!trackIds || trackIds.length === 0))) {
    return NextResponse.json(
      { error: "Missing type or trackIds" },
      { status: 400 }
    );
  }

  // Fetch current price
  let pepecashPerUsd = 0;
  try {
    const priceRes = await fetch(
      new URL("/api/price", request.url).toString()
    );
    const priceData = await priceRes.json();
    pepecashPerUsd = priceData.pepecashPerUsd;
  } catch {
    return NextResponse.json(
      { error: "Price feed unavailable" },
      { status: 503 }
    );
  }

  // Calculate amount
  let amountUsd: number;
  let resolvedTrackIds: string[];

  if (type === "bundle") {
    amountUsd = BUNDLE_PRICE_USD;
    resolvedTrackIds = generateTrackList().map((t) => t.id);
  } else {
    amountUsd = trackIds.length * SINGLE_TRACK_PRICE_USD;
    resolvedTrackIds = trackIds;
  }

  const amountPepecash = Math.ceil(amountUsd * pepecashPerUsd);
  const depositAddress = process.env.DEPOSIT_ADDRESS || "SET_YOUR_BTC_ADDRESS";

  // Persist to database
  const invoice = await prisma.invoice.create({
    data: {
      type,
      trackIds: JSON.stringify(resolvedTrackIds),
      amountUsd,
      amountPepecash,
      pepecashPerUsd,
      depositAddress,
      buyerAddress: session.address,
      status: "pending",
      expiresAt: new Date(Date.now() + INVOICE_EXPIRY_MINUTES * 60 * 1000),
    },
  });

  return NextResponse.json({
    id: invoice.id,
    type: invoice.type,
    trackIds: resolvedTrackIds,
    amountUsd: invoice.amountUsd,
    amountPepecash: invoice.amountPepecash,
    depositAddress: invoice.depositAddress,
    status: invoice.status,
    createdAt: invoice.createdAt.toISOString(),
    expiresAt: invoice.expiresAt.toISOString(),
  });
}
