"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  SINGLE_TRACK_PRICE_USD,
  BUNDLE_PRICE_USD,
} from "@/lib/constants";

import { useToast } from "@/components/Toast";

interface CheckoutModalProps {
  type: "single" | "bundle";
  trackIds: string[];
  pepecashPerUsd: number;
  onClose: () => void;
}

type InvoiceStatus = "creating" | "pending" | "polling" | "detected" | "paid" | "error" | "expired";

interface InvoiceData {
  id: string;
  amountPepecash: number;
  amountUsd: number;
  depositAddress: string;
  expiresAt: string;
}

export default function CheckoutModal({
  type,
  trackIds,
  pepecashPerUsd,
  onClose,
}: CheckoutModalProps) {
  const { showToast } = useToast();
  const [status, setStatus] = useState<InvoiceStatus>("creating");
  const [invoice, setInvoice] = useState<InvoiceData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState("");
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Create invoice on mount
  useEffect(() => {
    async function createInvoice() {
      try {
        const res = await fetch("/api/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type, trackIds }),
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to create invoice");
        }

        const data = await res.json();
        setInvoice(data);
        setStatus("polling");
        showToast("Invoice generated!", "success");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
        setStatus("error");
        showToast("Failed to create invoice", "error");
      }
    }

    createInvoice();
  }, [type, trackIds, showToast]);

  // Poll for payment every 10 seconds
  const checkPayment = useCallback(async () => {
    if (!invoice?.id) return;

    try {
      const res = await fetch(`/api/invoice/${invoice.id}/check`, {
        method: "POST",
      });
      const data = await res.json();

      if (data.status === "detected" || data.status === "confirmed" || data.status === "paid") {
        setStatus("detected");
        showToast("Payment detected!", "success");
        // Stop polling
        if (pollingRef.current) {
          clearInterval(pollingRef.current);
          pollingRef.current = null;
        }
      } else if (data.status === "expired") {
        setStatus("expired");
        showToast("Invoice expired", "info");
        if (pollingRef.current) {
          clearInterval(pollingRef.current);
          pollingRef.current = null;
        }
      }
    } catch {
      // Silently retry on next interval
    }
  }, [invoice?.id, showToast]);

  useEffect(() => {
    if (status !== "polling" || !invoice?.id) return;

    // Initial check immediately
    checkPayment();

    // Then poll every 10 seconds
    pollingRef.current = setInterval(checkPayment, 10000);

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
  }, [status, invoice?.id, checkPayment]);

  // Countdown timer
  useEffect(() => {
    if (!invoice?.expiresAt) return;

    const update = () => {
      const diff = new Date(invoice.expiresAt).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft("Expired");
        setStatus("expired");
        if (pollingRef.current) {
          clearInterval(pollingRef.current);
          pollingRef.current = null;
        }
        return;
      }
      const minutes = Math.floor(diff / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${minutes}:${seconds.toString().padStart(2, "0")}`);
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [invoice?.expiresAt]);

  const copyToClipboard = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    showToast(`Copied ${label} to clipboard`, "info");
  };


  const amountUsd = type === "bundle"
    ? BUNDLE_PRICE_USD
    : trackIds.length * SINGLE_TRACK_PRICE_USD;

  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center px-4"
      style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="glass-card w-full max-w-md p-6 relative"
        style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border-glass)",
        }}
      >
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
          style={{ background: "rgba(255,255,255,0.05)" }}
          id="close-checkout-btn"
        >
          ✕
        </button>

        {/* Status: Creating */}
        {status === "creating" && (
          <div className="text-center py-8">
            <div className="animate-spin w-8 h-8 border-2 border-t-transparent rounded-full mx-auto mb-4"
              style={{ borderColor: "var(--accent-green)", borderTopColor: "transparent" }}
            />
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              Creating your invoice…
            </p>
          </div>
        )}

        {/* Status: Error */}
        {status === "error" && (
          <div className="text-center py-8">
            <div className="text-4xl mb-4">⚠️</div>
            <p className="text-sm mb-4" style={{ color: "var(--accent-red)" }}>
              {error}
            </p>
            <button onClick={onClose} className="btn-secondary">
              Close
            </button>
          </div>
        )}

        {/* Status: Expired */}
        {status === "expired" && (
          <div className="text-center py-8">
            <div className="text-4xl mb-4">⏰</div>
            <h3 className="text-lg font-semibold mb-2">Invoice Expired</h3>
            <p className="text-sm mb-4" style={{ color: "var(--text-secondary)" }}>
              This invoice has expired. Please create a new one.
            </p>
            <button onClick={onClose} className="btn-secondary">
              Close
            </button>
          </div>
        )}

        {/* Status: Polling (awaiting payment) */}
        {status === "polling" && invoice && (
          <>
            <div className="text-center mb-6">
              <div className="badge-glow mx-auto w-fit mb-4">
                ⏳ AWAITING PAYMENT
              </div>
              <h3 className="text-lg font-semibold mb-1">
                {type === "bundle" ? "Full Album Bundle" : `${trackIds.length} Track${trackIds.length > 1 ? "s" : ""}`}
              </h3>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Invoice {invoice.id}
              </p>
            </div>

            {/* Amount */}
            <div
              className="rounded-xl p-4 mb-4 text-center"
              style={{
                background: "rgba(255,193,7,0.05)",
                border: "1px solid rgba(255,193,7,0.15)",
              }}
            >
              <div className="text-xs mb-1" style={{ color: "var(--text-muted)" }}>
                Send exactly
              </div>
              <div
                className="price-tag text-2xl font-bold cursor-pointer flex items-center justify-center gap-2"
                onClick={() => copyToClipboard(invoice.amountPepecash.toString(), "amount")}
              >
                {invoice.amountPepecash.toLocaleString()} PEPECASH
                <span className="text-xs font-normal" style={{ color: "var(--text-muted)" }}>
                  📋
                </span>
              </div>
              <div className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
                ≈ ${amountUsd.toFixed(2)} USD
              </div>
            </div>

            {/* Deposit address */}
            <div className="rounded-xl p-4 mb-4" style={{ background: "rgba(255,255,255,0.03)" }}>
              <div className="text-xs mb-2" style={{ color: "var(--text-muted)" }}>
                To this address
              </div>
              <div
                className="font-mono text-xs break-all cursor-pointer flex items-start gap-2"
                onClick={() => copyToClipboard(invoice.depositAddress, "address")}
              >
                <span className="flex-1">{invoice.depositAddress}</span>
                <span style={{ color: "var(--text-muted)" }}>
                  📋
                </span>
              </div>
            </div>

            {/* Timer */}
            <div className="flex items-center justify-between text-xs" style={{ color: "var(--text-muted)" }}>
              <span>Expires in</span>
              <span className="font-mono" style={{ color: timeLeft === "Expired" ? "var(--accent-red)" : "var(--text-secondary)" }}>
                {timeLeft}
              </span>
            </div>

            {/* Polling indicator */}
            <div className="mt-4 flex items-center justify-center gap-2 text-xs" style={{ color: "var(--text-muted)" }}>
              <div
                className="w-2 h-2 rounded-full animate-pulse"
                style={{ background: "var(--accent-green)" }}
              />
              Watching for your transaction…
            </div>
          </>
        )}

        {/* Status: Detected / Paid */}
        {(status === "detected" || status === "paid") && (
          <div className="text-center py-8">
            <div className="text-5xl mb-4">✅</div>
            <h3 className="text-lg font-semibold mb-2">Payment Detected!</h3>
            <p className="text-sm mb-6" style={{ color: "var(--text-secondary)" }}>
              Your transaction has been detected. Your tracks are ready to download!
            </p>
            <a
              href="/library"
              className="btn-primary px-8 py-3 inline-flex no-underline"
              id="go-to-library-btn"
            >
              🎵 Go to My Library
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
