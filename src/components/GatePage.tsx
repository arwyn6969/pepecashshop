"use client";

import { useWallet } from "@/context/WalletContext";

export default function GatePage() {
  const { isDetected, isConnecting, connect, error } = useWallet();

  return (
    <div className="flex-1 flex items-center justify-center px-4">
      {/* Floating orbs background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div
          className="absolute w-[500px] h-[500px] rounded-full opacity-[0.03]"
          style={{
            background: "radial-gradient(circle, #4caf50, transparent)",
            top: "10%",
            left: "15%",
            animation: "float 8s ease-in-out infinite",
          }}
        />
        <div
          className="absolute w-[400px] h-[400px] rounded-full opacity-[0.04]"
          style={{
            background: "radial-gradient(circle, #ab47bc, transparent)",
            bottom: "10%",
            right: "10%",
            animation: "float 10s ease-in-out infinite 2s",
          }}
        />
        <div
          className="absolute w-[300px] h-[300px] rounded-full opacity-[0.02]"
          style={{
            background: "radial-gradient(circle, #ffc107, transparent)",
            top: "50%",
            right: "30%",
            animation: "float 12s ease-in-out infinite 4s",
          }}
        />
      </div>

      <div className="max-w-lg w-full text-center">
        {/* Logo / Pepe icon */}
        <div
          className="mx-auto w-28 h-28 rounded-full flex items-center justify-center mb-8 animate-pulse-glow"
          style={{
            background: "linear-gradient(135deg, rgba(76,175,80,0.15), rgba(76,175,80,0.05))",
            border: "1px solid rgba(76,175,80,0.2)",
          }}
        >
          <span className="text-5xl">🐸</span>
        </div>

        {/* Title */}
        <h1
          className="text-4xl md:text-5xl font-bold mb-3 tracking-tight"
          style={{
            background: "linear-gradient(135deg, #f0f0f5, #8a8a9a)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          Pepecash Sessions
        </h1>

        <p className="text-lg mb-2" style={{ color: "var(--text-secondary)" }}>
          53 Exclusive Tracks
        </p>

        <div className="badge-glow mx-auto mb-8 w-fit">
          <span
            className="inline-block w-2 h-2 rounded-full"
            style={{ background: "var(--accent-green)" }}
          />
          TOKEN GATED
        </div>

        {/* Description */}
        <p
          className="text-sm mb-10 max-w-sm mx-auto leading-relaxed"
          style={{ color: "var(--text-muted)" }}
        >
          This storefront is exclusively available to{" "}
          <span style={{ color: "var(--accent-green)", fontWeight: 600 }}>
            PEPECASH
          </span>{" "}
          holders. Connect your XCP wallet to verify ownership and enter the
          shop.
        </p>

        {/* Connect button */}
        <button
          onClick={connect}
          disabled={isConnecting}
          className="btn-primary text-base px-10 py-4 w-full max-w-xs mx-auto"
          id="connect-wallet-btn"
        >
          {isConnecting ? (
            <>
              <svg
                className="animate-spin h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              Connecting…
            </>
          ) : (
            <>
              🔗 Connect XCP Wallet
            </>
          )}
        </button>

        {/* Wallet not detected hint */}
        {!isDetected && (
          <p className="mt-6 text-xs" style={{ color: "var(--text-muted)" }}>
            XCP Wallet Extension not detected.{" "}
            <a
              href="https://github.com/XCP/extension"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
              style={{ color: "var(--accent-green)" }}
            >
              Install it here →
            </a>
          </p>
        )}

        {/* Error display */}
        {error && (
          <div
            className="mt-6 mx-auto max-w-sm p-4 rounded-lg text-sm text-left"
            style={{
              background: "rgba(239, 83, 80, 0.08)",
              border: "1px solid rgba(239, 83, 80, 0.2)",
              color: "var(--accent-red)",
            }}
          >
            ⚠️ {error}
          </div>
        )}

        {/* Footer hint */}
        <p
          className="mt-12 text-xs"
          style={{ color: "var(--text-muted)" }}
        >
          Powered by Counterparty Protocol on Bitcoin
        </p>
      </div>
    </div>
  );
}
