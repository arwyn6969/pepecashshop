// ─── XCP Wallet Provider Types ─────────────────────────────────

export interface XcpConnectionProof {
  address: string;
  message: string;
  signature: string;
  verification: {
    method: string;
    format: string;
  };
}

export interface XcpRequestAccountsResult {
  accounts: string[];
  proof: XcpConnectionProof;
}

export interface XcpBalanceToken {
  asset: string;
  quantity: number;
  quantity_normalized: string;
}

export interface XcpBalancesResult {
  address: string;
  btc: { confirmed: number; unconfirmed: number };
  xcp: { quantity: number; quantity_normalized: string };
  tokens: XcpBalanceToken[];
}

export interface XcpProvider {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
  on(event: string, handler: (...args: unknown[]) => void): void;
  removeListener(event: string, handler: (...args: unknown[]) => void): void;
}

declare global {
  interface Window {
    xcpwallet?: XcpProvider;
  }
}

// ─── Application Types ─────────────────────────────────────────

export interface Track {
  id: string;
  number: number;
  title: string;
  duration: string; // "3:42"
  priceUsd: number;
  pricePepecash: number;
  fileKey: string; // S3/R2 key
}

export interface Album {
  title: string;
  artist: string;
  trackCount: number;
  totalDuration: string;
  singlePriceUsd: number;
  bundlePriceUsd: number;
  bundleDiscountPercent: number;
  tracks: Track[];
}

export interface Invoice {
  id: string;
  type: 'single' | 'bundle';
  trackIds: string[];
  amountPepecash: number;
  depositAddress: string;
  status: 'pending' | 'detected' | 'confirmed' | 'paid' | 'expired';
  createdAt: string;
  expiresAt: string;
}

export interface PriceData {
  pepecashPerUsd: number;
  pepecashUsdPrice: number;
  lastUpdated: string;
  source: string;
}

export interface UserSession {
  address: string;
  pepecashBalance: number;
  purchasedTrackIds: string[];
}
