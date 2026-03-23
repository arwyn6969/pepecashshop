import { NextResponse } from "next/server";

/**
 * GET /api/price
 * Returns the current PEPECASH/USD conversion rate.
 *
 * Strategy:
 *   1. Fetch BTC/USD from a public API (e.g., coingecko or mempool).
 *   2. Fetch PEPECASH/XCP and XCP/BTC from counterparty DEX or xchain.
 *   3. Calculate PEPECASH per USD.
 *
 * For MVP, we use a simplified approach: query xchain for last trade price.
 */

let cachedPrice: { pepecashPerUsd: number; pepecashUsdPrice: number; lastUpdated: string; source: string } | null = null;
let cacheTimestamp = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

async function fetchBtcUsd(): Promise<number> {
  try {
    const res = await fetch(
      "https://mempool.space/api/v1/prices",
      { next: { revalidate: 300 } }
    );
    if (res.ok) {
      const data = await res.json();
      return data.USD || 65000;
    }
  } catch {
    // fallback
  }
  return 65000; // safe fallback
}

async function fetchPepecashBtcPrice(): Promise<number> {
  try {
    // Try xchain market data
    const res = await fetch(
      "https://xchain.io/api/asset/PEPECASH",
      { next: { revalidate: 300 } }
    );
    if (res.ok) {
      const data = await res.json();
      // xchain returns estimated_value_btc or similar
      if (data.estimated_value_btc) {
        return parseFloat(data.estimated_value_btc);
      }
      // Fallback: check market_info
      if (data.market_info?.price_btc) {
        return parseFloat(data.market_info.price_btc);
      }
    }
  } catch {
    // fallback
  }

  // Hard fallback: approximate from known historical data
  // PEPECASH has traded around 0.000001-0.00001 BTC range
  return 0.000005;
}

export async function GET() {
  const now = Date.now();

  // Return cached if fresh
  if (cachedPrice && now - cacheTimestamp < CACHE_DURATION) {
    return NextResponse.json(cachedPrice);
  }

  try {
    const [btcUsd, pepecashBtc] = await Promise.all([
      fetchBtcUsd(),
      fetchPepecashBtcPrice(),
    ]);

    const pepecashUsdPrice = pepecashBtc * btcUsd;
    const pepecashPerUsd = pepecashUsdPrice > 0 ? 1 / pepecashUsdPrice : 0;

    cachedPrice = {
      pepecashPerUsd: Math.ceil(pepecashPerUsd), // round up to whole tokens
      pepecashUsdPrice,
      lastUpdated: new Date().toISOString(),
      source: "xchain.io + mempool.space",
    };
    cacheTimestamp = now;

    return NextResponse.json(cachedPrice);
  } catch (err) {
    console.error("Price fetch error:", err);

    // Return stale cache if available
    if (cachedPrice) {
      return NextResponse.json({
        ...cachedPrice,
        stale: true,
      });
    }

    return NextResponse.json(
      { error: "Failed to fetch price data" },
      { status: 500 }
    );
  }
}
