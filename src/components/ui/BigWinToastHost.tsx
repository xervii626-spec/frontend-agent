"use client";

import { useEffect, useState } from "react";

export type BigWinToast = {
  id: number;
  username: string;
  nickname: string;
  amountMmk: string;
  thresholdMmk: string;
};

type Props = {
  toasts: BigWinToast[];
  onDismiss: (id: number) => void;
};

export function BigWinToastHost({ toasts, onDismiss }: Props) {
  if (!toasts.length) return null;

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[80] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2">
      {toasts.map((t) => (
        <BigWinToastCard key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function BigWinToastCard({
  toast,
  onDismiss,
}: {
  toast: BigWinToast;
  onDismiss: (id: number) => void;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const show = requestAnimationFrame(() => setVisible(true));
    const hide = setTimeout(() => {
      setVisible(false);
      setTimeout(() => onDismiss(toast.id), 280);
    }, 8000);
    return () => {
      cancelAnimationFrame(show);
      clearTimeout(hide);
    };
  }, [toast.id, onDismiss]);

  return (
    <div
      className={`pointer-events-auto rounded-xl border border-[#d4af37]/55 bg-[#0c140f] px-4 py-3 shadow-[0_12px_40px_rgba(0,0,0,0.55)] transition-all duration-300 ${
        visible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
      }`}
      role="status"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[0.62rem] font-bold tracking-[0.16em] text-[#d4af37]">
            BIG WIN · YOUR PLAYER
          </p>
          <p className="mt-1 text-sm font-semibold text-[#f5efe0]">
            {toast.nickname || toast.username}{" "}
            <span className="font-normal text-[#8a8070]">@{toast.username}</span>
          </p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-[#e8c547]">
            {fmt(toast.amountMmk)} MMK
          </p>
          <p className="mt-0.5 text-[0.7rem] text-[#8a8070]">
            ≥ {fmt(toast.thresholdMmk)} MMK threshold
          </p>
        </div>
        <button
          type="button"
          onClick={() => onDismiss(toast.id)}
          className="text-[#8a8070] hover:text-[#e8c547]"
          aria-label="Dismiss"
        >
          ×
        </button>
      </div>
    </div>
  );
}

function fmt(n: string) {
  const v = Number(n);
  if (!Number.isFinite(v)) return n;
  return v.toLocaleString("en-US", { maximumFractionDigits: 2 });
}
