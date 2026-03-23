"use client";

import { useWallet } from "@/context/WalletContext";
import { useState, useEffect, useCallback, useRef } from "react";
import {
  generateTrackList,
  SINGLE_TRACK_PRICE_USD,
  BUNDLE_PRICE_USD,
  BUNDLE_DISCOUNT_PERCENT,
  ALBUM_TITLE,
  ALBUM_ARTIST,
  TRACK_COUNT,
} from "@/lib/constants";
import type { PriceData } from "@/lib/types";
import CheckoutModal from "@/components/CheckoutModal";
import Skeleton from "@/components/Skeleton";
import { useToast } from "@/components/Toast";

const tracks = generateTrackList();

export default function Storefront() {
  const { address, pepecashBalance, disconnect } = useWallet();
  const { showToast } = useToast();
  const [priceData, setPriceData] = useState<PriceData | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [checkoutType, setCheckoutType] = useState<"single" | "bundle" | null>(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Fetch price
  useEffect(() => {
    async function fetchPrice() {
      try {
        const res = await fetch("/api/price");
        if (res.ok) {
          const data = await res.json();
          setPriceData(data);
        }
      } catch (err) {
        console.error("Price fetch failed:", err);
        showToast("Failed to fetch current PEPECASH price", "error");
      }
    }
    fetchPrice();
    const interval = setInterval(fetchPrice, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [showToast]);

  const toggleTrack = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const selectAll = () => {
    setSelected(new Set(tracks.map((t) => t.id)));
    showToast(`Selected all ${tracks.length} tracks`, "info");
  };

  const clearSelection = () => {
    setSelected(new Set());
    showToast("Selection cleared", "info");
  };

  const handleTogglePreview = (e: React.MouseEvent, trackId: string) => {
    e.stopPropagation();
    if (playingTrackId === trackId) {
      audioRef.current?.pause();
      setPlayingTrackId(null);
    } else {
      setPlayingTrackId(trackId);
      // In production, this would be a 30s preview URL
      // For now, we show a toast to indicate the interaction
      showToast(`Previewing Track ${trackId.split("-")[1]}...`, "info");
    }
  };

  const pepecashPerTrack = priceData ? priceData.pepecashPerUsd * SINGLE_TRACK_PRICE_USD : 0;
  const bundlePepecash = priceData ? Math.ceil(priceData.pepecashPerUsd * BUNDLE_PRICE_USD) : 0;
  const selectedTotal = selected.size * pepecashPerTrack;

  const handleBuySelected = () => {
    if (selected.size === 0) return;
    setCheckoutType("single");
    setShowCheckout(true);
  };

  const handleBuyBundle = () => {
    setCheckoutType("bundle");
    setShowCheckout(true);
  };

  const handleDisconnect = () => {
    disconnect();
    showToast("Wallet disconnected", "info");
  };

  const shortAddr = address
    ? `${address.slice(0, 6)}…${address.slice(-4)}`
    : "";

  return (
    <div className="flex-1 flex flex-col">
      <audio ref={audioRef} hidden />
      {/* ─── Header Bar ─── */}
      <header
        className="sticky top-0 z-50 px-4 py-3 flex items-center justify-between"
        style={{
          background: "rgba(10,10,15,0.85)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid var(--border-glass)",
        }}
      >
        <div className="flex items-center gap-3">
          <span className="text-xl">🐸</span>
          <span className="font-semibold text-sm">{ALBUM_TITLE}</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="badge-glow">
            🟢 {pepecashBalance.toLocaleString()} PEPECASH
          </div>
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>
            {shortAddr}
          </div>
          <button
            onClick={handleDisconnect}
            className="text-xs px-3 py-1.5 rounded-md cursor-pointer"
            style={{
              background: "rgba(255,255,255,0.05)",
              border: "1px solid var(--border-glass)",
              color: "var(--text-secondary)",
            }}
            id="disconnect-btn"
          >
            Disconnect
          </button>
        </div>
      </header>

      {/* ─── Hero Section ─── */}
      <section className="px-4 py-12 md:py-16 text-center">
        <h1
          className="text-4xl md:text-6xl font-bold mb-2 tracking-tight"
          style={{
            background: "linear-gradient(135deg, #f0f0f5, #8a8a9a)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          {ALBUM_TITLE}
        </h1>
        <p className="text-lg mb-4" style={{ color: "var(--text-secondary)" }}>
          by {ALBUM_ARTIST}
        </p>
        <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>
          {TRACK_COUNT} tracks • Pay with PEPECASH
        </p>

        {/* Price info */}
        <div className="flex flex-wrap gap-4 justify-center mb-8">
          <div className="glass-card px-6 py-4 text-center" style={{ cursor: "default" }}>
            <div className="text-xs mb-1" style={{ color: "var(--text-muted)" }}>
              Per Track
            </div>
            <div className="price-tag text-xl min-w-[140px] flex justify-center">
              {pepecashPerTrack > 0
                ? `${Math.ceil(pepecashPerTrack).toLocaleString()} PEPECASH`
                : <Skeleton className="h-6 w-32" />}
            </div>
            <div className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
              ≈ ${SINGLE_TRACK_PRICE_USD.toFixed(2)} USD
            </div>
          </div>

          <div
            className="glass-card px-6 py-4 text-center relative overflow-hidden"
            style={{ cursor: "default" }}
          >
            <div
              className="absolute top-0 right-0 px-2 py-0.5 text-[10px] font-bold rounded-bl-lg"
              style={{
                background: "var(--accent-green)",
                color: "#000",
              }}
            >
              SAVE {BUNDLE_DISCOUNT_PERCENT}%
            </div>
            <div className="text-xs mb-1" style={{ color: "var(--text-muted)" }}>
              Full Album Bundle
            </div>
            <div className="price-tag text-xl min-w-[140px] flex justify-center">
              {bundlePepecash > 0
                ? `${bundlePepecash.toLocaleString()} PEPECASH`
                : <Skeleton className="h-6 w-32" />}
            </div>
            <div className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
              ≈ ${BUNDLE_PRICE_USD.toFixed(2)} USD
            </div>
          </div>
        </div>

        {/* Bundle CTA */}
        <button
          onClick={handleBuyBundle}
          className="btn-primary text-base px-10 py-4"
          id="buy-bundle-btn"
          disabled={!priceData}
        >
          🎵 Buy Full Album — ${BUNDLE_PRICE_USD}
        </button>
      </section>

      {/* ─── Track List ─── */}
      <section className="px-4 pb-32 max-w-4xl mx-auto w-full">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Track List</h2>
          <div className="flex gap-2 text-xs">
            <button
              onClick={selectAll}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              Select All
            </button>
            {selected.size > 0 && (
              <button
                onClick={clearSelection}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                Clear ({selected.size})
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2">
          {tracks.map((track) => {
            const isSelected = selected.has(track.id);
            const isPlaying = playingTrackId === track.id;
            return (
              <div
                key={track.id}
                onClick={() => toggleTrack(track.id)}
                className="glass-card flex items-center gap-4 px-4 py-3 cursor-pointer group"
                style={{
                  borderColor: isSelected
                    ? "rgba(76,175,80,0.3)"
                    : undefined,
                  background: isSelected
                    ? "rgba(76,175,80,0.05)"
                    : undefined,
                }}
                id={`track-${track.number}`}
              >
                {/* Play Button */}
                <button
                  onClick={(e) => handleTogglePreview(e, track.id)}
                  className="w-8 h-8 rounded-full flex items-center justify-center transition-colors shrink-0"
                  style={{
                    background: isPlaying ? "var(--accent-green)" : "rgba(255,255,255,0.05)",
                    border: "1px solid var(--border-glass)",
                    color: isPlaying ? "#000" : "var(--text-secondary)",
                  }}
                >
                  {isPlaying ? "⏸" : "▶"}
                </button>

                {/* Checkbox */}
                <div
                  className="w-5 h-5 rounded shrink-0 flex items-center justify-center transition-all"
                  style={{
                    border: `2px solid ${isSelected ? "var(--accent-green)" : "rgba(255,255,255,0.15)"}`,
                    background: isSelected ? "var(--accent-green)" : "transparent",
                  }}
                >
                  {isSelected && (
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path
                        d="M2 6L5 9L10 3"
                        stroke="#000"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </div>

                {/* Track number */}
                <span
                  className="w-8 text-right text-sm font-mono shrink-0"
                  style={{ color: "var(--text-muted)" }}
                >
                  {track.number.toString().padStart(2, "0")}
                </span>

                {/* Title */}
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">
                    {track.title}
                  </div>
                </div>

                {/* Duration */}
                <span
                  className="text-xs shrink-0"
                  style={{ color: "var(--text-muted)" }}
                >
                  {track.duration}
                </span>

                {/* Price */}
                <span className="price-tag text-xs shrink-0 w-28 text-right">
                  {pepecashPerTrack > 0
                    ? `${Math.ceil(pepecashPerTrack).toLocaleString()} PEPE`
                    : <Skeleton className="h-4 w-20 float-right" />}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* ─── Floating bottom bar ─── */}
      {selected.size > 0 && (
        <div
          className="fixed bottom-0 left-0 right-0 z-50 px-4 py-4"
          style={{
            background: "rgba(10,10,15,0.92)",
            backdropFilter: "blur(20px)",
            borderTop: "1px solid var(--border-glass)",
          }}
        >
          <div className="max-w-4xl mx-auto flex items-center justify-between">
            <div>
              <span className="text-sm font-medium">
                {selected.size} track{selected.size > 1 ? "s" : ""} selected
              </span>
              <span className="price-tag text-sm ml-3">
                {selectedTotal > 0
                  ? `${Math.ceil(selectedTotal).toLocaleString()} PEPECASH`
                  : ""}
              </span>
              <span
                className="text-xs ml-2"
                style={{ color: "var(--text-muted)" }}
              >
                ≈ ${(selected.size * SINGLE_TRACK_PRICE_USD).toFixed(2)} USD
              </span>
            </div>
            <button
              onClick={handleBuySelected}
              className="btn-primary py-3 px-6"
              id="buy-selected-btn"
            >
              Buy Selected
            </button>
          </div>
        </div>
      )}

      {/* ─── Checkout Modal ─── */}
      {showCheckout && checkoutType && (
        <CheckoutModal
          type={checkoutType}
          trackIds={Array.from(selected)}
          pepecashPerUsd={priceData?.pepecashPerUsd || 0}
          onClose={() => setShowCheckout(false)}
        />
      )}
    </div>
  );
}
