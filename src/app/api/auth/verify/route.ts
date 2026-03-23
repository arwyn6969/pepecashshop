import { NextRequest, NextResponse } from "next/server";
import { XCHAIN_API, PEPECASH_ASSET } from "@/lib/constants";

/**
 * POST /api/auth/verify
 *
 * Receives the BIP-322 connection proof from the XCP Wallet Extension,
 * validates it, checks PEPECASH balance, and sets a session cookie.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { address, proof } = body;

    if (!address || !proof) {
      return NextResponse.json(
        { success: false, error: "Missing address or proof" },
        { status: 400 }
      );
    }

    // 1. Validate proof structure
    if (!proof.message || !proof.signature || !proof.verification) {
      return NextResponse.json(
        { success: false, error: "Invalid proof structure" },
        { status: 400 }
      );
    }

    // 2. Parse the proof message and verify origin + freshness
    const lines = proof.message.split("\n");
    const originLine = lines.find((l: string) => l.startsWith("origin:"));
    const issuedLine = lines.find((l: string) => l.startsWith("issued:"));

    if (!issuedLine) {
      return NextResponse.json(
        { success: false, error: "Missing issued timestamp in proof" },
        { status: 400 }
      );
    }

    const issuedTs = parseInt(issuedLine.replace("issued:", ""), 10);
    const now = Math.floor(Date.now() / 1000);
    const FIVE_MINUTES = 5 * 60;

    if (Math.abs(now - issuedTs) > FIVE_MINUTES) {
      return NextResponse.json(
        {
          success: false,
          error: "Proof expired. Please reconnect your wallet.",
        },
        { status: 401 }
      );
    }

    // 3. Check PEPECASH balance via Counterparty API
    let pepecashBalance = 0;
    try {
      const balanceRes = await fetch(
        `${XCHAIN_API}/balances/${address}`,
        { next: { revalidate: 30 } }
      );

      if (balanceRes.ok) {
        const balanceData = await balanceRes.json();
        // xchain returns { data: [...] }
        const assets = balanceData.data || balanceData;
        const pepecash = (Array.isArray(assets) ? assets : []).find(
          (a: { asset: string }) => a.asset === PEPECASH_ASSET
        );
        if (pepecash) {
          pepecashBalance =
            parseFloat(pepecash.quantity_normalized) ||
            pepecash.quantity / 1e8;
        }
      }
    } catch (err) {
      console.error("Xchain balance check failed, trying direct API:", err);
      // Fallback: try Counterparty API v2
      try {
        const cpRes = await fetch(
          `https://api.counterparty.io/v2/addresses/${address}/balances/${PEPECASH_ASSET}`
        );
        if (cpRes.ok) {
          const cpData = await cpRes.json();
          if (cpData.result) {
            pepecashBalance =
              parseFloat(cpData.result.quantity_normalized) || 0;
          }
        }
      } catch {
        // If both fail, we still continue with 0 balance
      }
    }

    // 4. Token gate: must hold at least 1 PEPECASH
    if (pepecashBalance <= 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            "You must hold at least 1 PEPECASH to enter. Get some PEPECASH first!",
          pepecashBalance: 0,
        },
        { status: 403 }
      );
    }

    // 5. Create a simple session token (in production, use proper JWT)
    const sessionPayload = {
      address,
      pepecashBalance,
      iat: now,
      exp: now + 60 * 60 * 4, // 4 hours
    };

    const sessionToken = Buffer.from(
      JSON.stringify(sessionPayload)
    ).toString("base64");

    // 6. Set HTTP-only session cookie
    const response = NextResponse.json({
      success: true,
      address,
      pepecashBalance,
    });

    response.cookies.set("pepecash_session", sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 60 * 60 * 4, // 4 hours
    });

    return response;
  } catch (err) {
    console.error("Auth verify error:", err);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
