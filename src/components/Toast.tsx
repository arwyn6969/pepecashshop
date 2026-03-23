"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from "react";

type ToastType = "success" | "error" | "info";

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  toasts: Toast[];
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback(
    (message: string, type: ToastType = "info") => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    []
  );

  return (
    <ToastContext.Provider value={{ toasts, showToast }}>
      {children}
      {/* Toast container */}
      <div
        className="fixed bottom-6 right-6 z-[200] flex flex-col-reverse gap-2 pointer-events-none"
        style={{ maxWidth: "360px" }}
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto rounded-xl px-4 py-3 text-sm font-medium shadow-lg"
            style={{
              background:
                toast.type === "success"
                  ? "rgba(76,175,80,0.9)"
                  : toast.type === "error"
                    ? "rgba(239,83,80,0.9)"
                    : "rgba(22,22,31,0.95)",
              color: "#fff",
              border: `1px solid ${
                toast.type === "success"
                  ? "rgba(76,175,80,0.4)"
                  : toast.type === "error"
                    ? "rgba(239,83,80,0.4)"
                    : "rgba(255,255,255,0.1)"
              }`,
              backdropFilter: "blur(12px)",
              animation: "slideUp 0.3s ease-out",
            }}
          >
            {toast.type === "success" && "✅ "}
            {toast.type === "error" && "❌ "}
            {toast.type === "info" && "ℹ️ "}
            {toast.message}
          </div>
        ))}
      </div>
      <style jsx global>{`
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(12px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>
    </ToastContext.Provider>
  );
}
