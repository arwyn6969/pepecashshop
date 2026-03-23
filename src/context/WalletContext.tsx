"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import type {
  XcpProvider,
  XcpRequestAccountsResult,
  XcpBalancesResult,
  XcpBalanceToken,
} from "@/lib/types";

interface WalletState {
  isDetected: boolean;
  isConnecting: boolean;
  isConnected: boolean;
  address: string | null;
  pepecashBalance: number;
  allTokens: XcpBalanceToken[];
  error: string | null;
}

interface WalletContextValue extends WalletState {
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  provider: XcpProvider | null;
}

const WalletContext = createContext<WalletContextValue | null>(null);

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside <WalletProvider>");
  return ctx;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [provider, setProvider] = useState<XcpProvider | null>(null);
  const [state, setState] = useState<WalletState>({
    isDetected: false,
    isConnecting: false,
    isConnected: false,
    address: null,
    pepecashBalance: 0,
    allTokens: [],
    error: null,
  });

  // Detect provider
  useEffect(() => {
    function onDetected() {
      if (window.xcpwallet) {
        setProvider(window.xcpwallet);
        setState((s) => ({ ...s, isDetected: true }));
      }
    }

    if (window.xcpwallet) {
      onDetected();
    } else {
      window.addEventListener("xcp-wallet#initialized", onDetected);
      // Request re-announcement for SPAs
      window.dispatchEvent(new Event("xcp-wallet#discover"));
    }

    return () => {
      window.removeEventListener("xcp-wallet#initialized", onDetected);
    };
  }, []);

  // Listen to account changes
  useEffect(() => {
    if (!provider) return;

    const handler = (accounts: unknown) => {
      const accs = accounts as string[];
      if (accs.length === 0) {
        setState((s) => ({
          ...s,
          isConnected: false,
          address: null,
          pepecashBalance: 0,
          allTokens: [],
        }));
      }
    };

    provider.on("accountsChanged", handler);
    provider.on("disconnect", () =>
      setState((s) => ({
        ...s,
        isConnected: false,
        address: null,
        pepecashBalance: 0,
        allTokens: [],
      }))
    );

    return () => {
      provider.removeListener("accountsChanged", handler);
    };
  }, [provider]);

  const fetchBalances = useCallback(
    async (addr: string) => {
      if (!provider) return;
      try {
        const result = (await provider.request({
          method: "xcp_getBalances",
        })) as XcpBalancesResult;

        const pepecash = result.tokens?.find(
          (t) => t.asset === "PEPECASH"
        );

        setState((s) => ({
          ...s,
          pepecashBalance: pepecash
            ? parseFloat(pepecash.quantity_normalized)
            : 0,
          allTokens: result.tokens || [],
        }));
      } catch (err) {
        console.error("Failed to fetch balances:", err);
      }
    },
    [provider]
  );

  const connect = useCallback(async () => {
    if (!provider) {
      setState((s) => ({
        ...s,
        error: "XCP Wallet Extension not detected. Please install it first.",
      }));
      return;
    }

    setState((s) => ({ ...s, isConnecting: true, error: null }));

    try {
      const result = (await provider.request({
        method: "xcp_requestAccounts",
      })) as XcpRequestAccountsResult;

      if (!result.accounts || result.accounts.length === 0) {
        throw new Error("No accounts returned");
      }

      const address = result.accounts[0];

      // Verify the proof server-side and create session
      const verifyRes = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address,
          proof: result.proof,
        }),
      });

      const verifyData = await verifyRes.json();

      if (!verifyRes.ok || !verifyData.success) {
        throw new Error(
          verifyData.error || "Token gate verification failed"
        );
      }

      setState((s) => ({
        ...s,
        isConnecting: false,
        isConnected: true,
        address,
        pepecashBalance: verifyData.pepecashBalance || 0,
      }));

      await fetchBalances(address);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Connection failed";
      setState((s) => ({
        ...s,
        isConnecting: false,
        error: message,
      }));
    }
  }, [provider, fetchBalances]);

  const disconnect = useCallback(async () => {
    if (provider) {
      try {
        await provider.request({ method: "xcp_disconnect" });
      } catch {
        // ignore
      }
    }
    // Clear server session
    await fetch("/api/auth/logout", { method: "POST" });
    setState((s) => ({
      ...s,
      isConnected: false,
      address: null,
      pepecashBalance: 0,
      allTokens: [],
      error: null,
    }));
  }, [provider]);

  return (
    <WalletContext.Provider
      value={{ ...state, connect, disconnect, provider }}
    >
      {children}
    </WalletContext.Provider>
  );
}
