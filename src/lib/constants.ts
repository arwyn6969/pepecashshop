// ─── Album Metadata ────────────────────────────────────────────

export const ALBUM_TITLE = "Pepecash Sessions";
export const ALBUM_ARTIST = "Arwyn Hughes";
export const TRACK_COUNT = 53;
export const SINGLE_TRACK_PRICE_USD = 1.0;
export const BUNDLE_PRICE_USD = 30.0; // ~$0.57 per track
export const BUNDLE_DISCOUNT_PERCENT = Math.round(
  ((TRACK_COUNT * SINGLE_TRACK_PRICE_USD - BUNDLE_PRICE_USD) /
    (TRACK_COUNT * SINGLE_TRACK_PRICE_USD)) *
    100
);

// ─── Counterparty / Payment ────────────────────────────────────

export const PEPECASH_ASSET = "PEPECASH";
export const DEPOSIT_ADDRESS = ""; // Set your master deposit BTC address
export const INVOICE_EXPIRY_MINUTES = 60;

// ─── API Endpoints ─────────────────────────────────────────────

export const XCHAIN_API = "https://xchain.io/api";
export const COUNTERPARTY_API = "https://api.counterparty.io/v2";

// ─── Track List ────────────────────────────────────────────────

export function generateTrackList() {
  const tracks = [];
  for (let i = 1; i <= TRACK_COUNT; i++) {
    tracks.push({
      id: `track-${i.toString().padStart(2, "0")}`,
      number: i,
      title: `Track ${i.toString().padStart(2, "0")}`,
      duration: `${Math.floor(Math.random() * 3) + 2}:${Math.floor(Math.random() * 60)
        .toString()
        .padStart(2, "0")}`,
      priceUsd: SINGLE_TRACK_PRICE_USD,
      pricePepecash: 0, // calculated dynamically
      fileKey: `tracks/track-${i.toString().padStart(2, "0")}.mp3`,
    });
  }
  return tracks;
}
