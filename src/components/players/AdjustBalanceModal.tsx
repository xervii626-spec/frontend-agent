"use client";

import { FormEvent, useState } from "react";
import type { PlayerRow } from "./players-data";

type Props = {
  player: PlayerRow;
  mmkPerUsd?: number;
  busy?: boolean;
  onClose: () => void;
  onSubmit: (input: {
    direction: "credit" | "debit";
    amount: string;
    note?: string;
  }) => Promise<void>;
};

/**
 * MMK-only adjust form. The operator types a signed MMK amount
 * (+ adds, − removes); conversion to the internal USD balance
 * happens here so the rest of the panel never deals in USD.
 */
export function AdjustBalanceModal({
  player,
  mmkPerUsd = 4500,
  busy,
  onClose,
  onSubmit,
}: Props) {
  const [amountMmk, setAmountMmk] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const currentMmkExact = player.balanceUsd * mmkPerUsd;
  const currentMmk = Math.round(currentMmkExact);
  const parsed = /^-?\d+$/.test(amountMmk) ? Number(amountMmk) : NaN;
  const isValidAmount = Number.isFinite(parsed) && parsed !== 0;
  const exceedsBalance =
    isValidAmount && parsed < 0 && Math.abs(parsed) > currentMmkExact;
  const newBalanceMmk = isValidAmount ? currentMmk + parsed : null;

  const fmt = (n: number) =>
    n.toLocaleString("en-US", { maximumFractionDigits: 0 });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!isValidAmount) {
      setError("Enter an MMK amount (use − for removing funds).");
      return;
    }
    if (exceedsBalance) {
      setError("Remove amount is more than the current balance.");
      return;
    }
    // Convert MMK → internal USD (max 4 decimals, as the API expects)
    const amountUsd = (Math.abs(parsed) / mmkPerUsd).toFixed(4);
    if (Number(amountUsd) <= 0) {
      setError("Amount is too small.");
      return;
    }
    try {
      await onSubmit({
        direction: parsed > 0 ? "credit" : "debit",
        amount: amountUsd,
        note: note.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(extractError(err));
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="adjust-balance-title"
        className="w-full max-w-md rounded-xl border border-[#d4af37]/45 bg-[#0c0c0c] p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              id="adjust-balance-title"
              className="font-[family-name:var(--font-cinzel)] text-lg tracking-[0.12em] text-[#e8c547]"
            >
              ADJUST BALANCE
            </h3>
            <p className="mt-1 text-sm text-[#9a9280]">
              {player.username} · Current:{" "}
              <span className="font-semibold text-[#e8c547]">
                {fmt(currentMmk)} MMK
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#9a9280] hover:text-[#e8c547]"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <label className="block">
            <span className="mb-1 block text-[0.7rem] font-semibold tracking-[0.12em] text-[#d4af37]">
              ADJUST AMOUNT (MMK)
            </span>
            <input
              value={amountMmk}
              onChange={(e) => {
                const v = e.target.value.replace(/[^\d-]/g, "");
                // Keep a single optional leading minus
                const cleaned = v.startsWith("-")
                  ? "-" + v.slice(1).replace(/-/g, "")
                  : v.replace(/-/g, "");
                setAmountMmk(cleaned);
              }}
              inputMode="text"
              placeholder="e.g. 50000 or -20000"
              className="w-full rounded-md border border-[#3a3220] bg-[#101010] px-3 py-2.5 text-sm text-[#f5efe0] placeholder:text-[#6b6560]"
              disabled={busy}
            />
            <p className="mt-1.5 text-[0.75rem] text-[#9a9280]">
              Positive adds funds · negative removes funds
            </p>
            {isValidAmount && newBalanceMmk !== null ? (
              <p
                className={`mt-1.5 text-[0.8rem] font-semibold ${
                  exceedsBalance
                    ? "text-[#ff8f8f]"
                    : parsed > 0
                      ? "text-[#7dffa3]"
                      : "text-[#ff8f8f]"
                }`}
              >
                {parsed > 0 ? "+" : "−"}
                {fmt(Math.abs(parsed))} MMK → New balance ≈{" "}
                {fmt(newBalanceMmk)} MMK
                {exceedsBalance ? " (exceeds balance)" : ""}
              </p>
            ) : null}
          </label>

          <label className="block">
            <span className="mb-1 block text-[0.7rem] font-semibold tracking-[0.12em] text-[#d4af37]">
              NOTE (OPTIONAL)
            </span>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Reason for adjustment"
              className="w-full rounded-md border border-[#3a3220] bg-[#101010] px-3 py-2.5 text-sm text-[#f5efe0] placeholder:text-[#6b6560]"
              disabled={busy}
            />
          </label>

          {error ? (
            <p className="rounded-md border border-[#e74c3c]/40 bg-[rgba(120,30,30,0.25)] px-3 py-2 text-sm text-[#ff8f8f]">
              {error}
            </p>
          ) : null}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-md border border-[#3a3220] px-3 py-2.5 text-sm text-[#c5bba3]"
              disabled={busy}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="flex-1 rounded-md bg-[linear-gradient(180deg,#e0c56a_0%,#d4af37_55%,#b8922a_100%)] px-3 py-2.5 text-sm font-extrabold tracking-[0.1em] text-[#1a1205] disabled:opacity-60"
            >
              {busy ? "SAVING…" : "ADJUST BALANCE"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function extractError(err: unknown): string {
  if (err && typeof err === "object" && "data" in err) {
    const data = (err as { data?: { message?: unknown } }).data;
    const message = data?.message;
    if (Array.isArray(message)) return message.join(", ");
    if (typeof message === "string" && message.trim()) return message;
  }
  return "Could not adjust balance.";
}
