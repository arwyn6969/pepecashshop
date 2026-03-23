"use client";

import { useWallet } from "@/context/WalletContext";
import { useEffect, useState } from "react";
import { generateTrackList, ALBUM_TITLE, ALBUM_ARTIST } from "@/lib/constants";
import Link from "next/link";
import { useToast } from "@/components/Toast";
import Skeleton from "@/components/Skeleton";

interface PurchaseRecord {
  id: string;
  trackIds: string[];
  completedAt: string;
}

const allTracks = generateTrackList();

export default function LibraryPage() {
  const { isConnected, address } = useWallet();
  const { showToast } = useToast();
  const [purchases, setPurchases] = useState<PurchaseRecord[]>([]);
  const [ownedTrackIds, setOwnedTrackIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchPurchases() {
      try {
        const res = await fetch("/api/library");
        if (res.ok) {
          const data = await res.json();
          setPurchases(data.purchases || []);

          const ids = new Set<string>();
          for (const p of data.purchases || []) {
            for (const id of p.trackIds) {
              ids.add(id);
            }
          }
          setOwnedTrackIds(ids);
        }
      } catch (err) {
        console.error("Failed to fetch library:", err);
        showToast("Failed to fetch your library", "error");
      } finally {
        setLoading(false);
      }
    }

    if (isConnected) {
      fetchPurchases();
    } else {
      setLoading(false);
    }
  }, [isConnected, showToast]);

  const handleDownload = async (trackId: string) => {
    setDownloadingId(trackId);
    showToast("Generating download link...", "info");
    try {
      const res = await fetch(`/api/download/${trackId}`);
      const data = await res.json();

      if (res.ok && data.downloadUrl) {
        window.open(data.downloadUrl, "_blank");
        showToast("Download started!", "success");
      } else {
        showToast(data.error || "Download failed", "error");
      }
    } catch {
      showToast("Download failed. Please try again.", "error");
    } finally {
      setDownloadingId(null);
    }
  };

  if (!isConnected) {
    return (
      <div className="flex-1 flex items-center justify-center px-4">
        <div className="text-center">
          <div className="text-5xl mb-4">🔒</div>
          <h2 className="text-xl font-semibold mb-2">Connect Your Wallet</h2>
          <p className="text-sm mb-6" style={{ color: "var(--text-secondary)" }}>
            Connect your XCP wallet to view your purchased tracks.
          </p>
          <Link href="/" className="btn-primary px-6 py-3 no-underline inline-flex">
            ← Back to Store
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      {/* Header */}
      <header
        className="sticky top-0 z-50 px-4 py-3 flex items-center justify-between"
        style={{
          background: "rgba(10,10,15,0.85)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid var(--border-glass)",
        }}
      >
        <div className="flex items-center gap-3">
          <Link href="/" className="text-sm no-underline" style={{ color: "var(--text-muted)" }}>
            ← Store
          </Link>
          <span className="text-sm font-semibold">My Library</span>
        </div>
        <div className="badge-glow text-[10px]">
          {address?.slice(0, 6)}…{address?.slice(-4)}
        </div>
      </header>

      {/* Content */}
      <section className="px-4 py-8 max-w-4xl mx-auto w-full">
        <h1
          className="text-3xl md:text-4xl font-bold mb-2 tracking-tight"
          style={{
            background: "linear-gradient(135deg, #f0f0f5, #8a8a9a)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          My Library
        </h1>
        <p className="text-sm mb-8" style={{ color: "var(--text-secondary)" }}>
          {loading ? (
            <Skeleton className="h-4 w-48" />
          ) : (
            `${ownedTrackIds.size} track${ownedTrackIds.size !== 1 ? "s" : ""} purchased from ${ALBUM_TITLE} by ${ALBUM_ARTIST}`
          )}
        </p>

        {loading && (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        )}

        {!loading && ownedTrackIds.size === 0 && (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">🎵</div>
            <h3 className="text-lg font-semibold mb-2">No Tracks Yet</h3>
            <p className="text-sm mb-6" style={{ color: "var(--text-secondary)" }}>
              You haven&apos;t purchased any tracks yet. Head to the store to get started!
            </p>
            <Link href="/" className="btn-primary px-8 py-3 no-underline inline-flex">
              🛒 Go to Store
            </Link>
          </div>
        )}

        {!loading && ownedTrackIds.size > 0 && (
          <div className="space-y-2">
            {allTracks
              .filter((track) => ownedTrackIds.has(track.id))
              .map((track) => (
                <div
                  key={track.id}
                  className="glass-card flex items-center gap-4 px-4 py-3"
                  style={{ cursor: "default" }}
                >
                  {/* Track number */}
                  <span
                    className="w-8 text-right text-sm font-mono shrink-0"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {track.number.toString().padStart(2, "0")}
                  </span>

                  {/* Track details */}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">
                      {track.title}
                    </div>
                    <div className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {track.duration}
                    </div>
                  </div>

                  {/* Owned badge */}
                  <span className="badge-glow text-[10px]">OWNED</span>

                  {/* Download button */}
                  <button
                    onClick={() => handleDownload(track.id)}
                    disabled={downloadingId === track.id}
                    className="btn-primary py-2 px-4 text-xs"
                    id={`download-${track.id}`}
                  >
                    {downloadingId === track.id ? (
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                    ) : (
                      "⬇ Download"
                    )}
                  </button>
                </div>
              ))}
          </div>
        )}

        {/* Purchase history */}
        {!loading && purchases.length > 0 && (
          <div className="mt-12">
            <h2 className="text-lg font-semibold mb-4">Purchase History</h2>
            <div className="space-y-2">
              {purchases.map((p) => (
                <div
                  key={p.id}
                  className="glass-card px-4 py-3 flex items-center justify-between"
                  style={{ cursor: "default" }}
                >
                  <div>
                    <div className="text-sm font-medium">
                      {p.trackIds.length === allTracks.length
                        ? "Full Album Bundle"
                        : `${p.trackIds.length} track${p.trackIds.length > 1 ? "s" : ""}`}
                    </div>
                    <div className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {new Date(p.completedAt).toLocaleDateString()}
                    </div>
                  </div>
                  <span className="badge-glow text-[10px]">✓ COMPLETED</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
