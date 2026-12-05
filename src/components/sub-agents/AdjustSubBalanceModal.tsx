"use client";

import { FormEvent, useState } from "react";

type Props = {
  sub: {
    id: number;
    username: string;
    balanceMmk: string;
  };
  /** Master's available float — credits transfer from this */
  availableBalanceMmk?: string | null;
  busy?: boolean;
  onClose: () => void;
  onSubmit: (input: {
    direction: "credit" | "debit";
    amountMmk: string;
    note?: string;
  }) => Promise<void>;
};

/** Signed MMK adjust for a sub-agent float balance. */
export function AdjustSubBalanceModal({
  sub,
  availableBalanceMmk,
  busy,
  onClose,
  onSubmit,
}: Props) {
  const [amountMmk, setAmountMmk] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const current = Number(sub.balanceMmk);
  const masterHave = Number(availableBalanceMmk ?? NaN);
  const parsed = /^-?\d+(\.\d{1,2})?$/.test(amountMmk)
    ? Number(amountMmk)
    : NaN;
  const isValid = Number.isFinite(parsed) && parsed !== 0;
  const exceeds = isValid && parsed < 0 && Math.abs(parsed) > current + 1e-9;
  const exceedsMaster =
    isValid &&
    parsed > 0 &&
    Number.isFinite(masterHave) &&
    parsed > masterHave + 1e-9;
  const next = isValid ? current + parsed : null;
  const fmt = (n: number) =>
    n.toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!isValid) {
      setError("Enter an MMK amount (use − to remove).");
      return;
    }
    if (exceeds) {
      setError("Remove amount is more than the current balance.");
      return;
    }
    if (exceedsMaster) {
      setError(
        `Not enough master float (have ${fmt(masterHave)} MMK). Request more from admin first.`,
      );
      return;
    }
    try {
      await onSubmit({
        direction: parsed > 0 ? "credit" : "debit",
        amountMmk: Math.abs(parsed).toFixed(2),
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
        aria-labelledby="adjust-sub-balance-title"
        className="w-full max-w-md rounded-xl border border-[#d4af37]/45 bg-[#0c0c0c] p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              id="adjust-sub-balance-title"
              className="font-[family-name:var(--font-cinzel)] text-lg tracking-[0.12em] text-[#e8c547]"
            >
              ADJUST BALANCE
            </h3>
            <p className="mt-1 text-sm text-[#9a9280]">
              {sub.username} · Current: {fmt(current)} MMK
              {Number.isFinite(masterHave)
                ? ` · Your float: ${fmt(masterHave)} MMK`
                : ""}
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
                const v = e.target.value.replace(/[^\d.\-]/g, "");
                if ((v.match(/-/g) || []).length > 1) return;
                if (v.indexOf("-") > 0) return;
                if ((v.match(/\./g) || []).length > 1) return;
                setAmountMmk(v);
              }}
              placeholder="e.g. 50000 or -20000"
              className="w-full rounded-md border border-[#3a3220] bg-[#101010] px-3 py-2.5 text-sm text-[#f5efe0] placeholder:text-[#6b6560]"
              disabled={busy}
              inputMode="decimal"
            />
            <p className="mt-1 text-[0.7rem] text-[#8a8070]">
              Positive transfers from your float · negative returns to your float
            </p>
          </label>

          {next != null ? (
            <p
              className={`rounded-md border px-3 py-2 text-sm ${
                parsed > 0
                  ? exceedsMaster
                    ? "border-[#e74c3c]/35 bg-[rgba(120,30,30,0.25)] text-[#ff8f8f]"
                    : "border-[#2ecc71]/35 bg-[rgba(22,90,50,0.25)] text-[#7dffa3]"
                  : "border-[#e74c3c]/35 bg-[rgba(120,30,30,0.25)] text-[#ff8f8f]"
              }`}
            >
              {parsed > 0 ? "+" : "−"}
              {fmt(Math.abs(parsed))} MMK → New balance ≈ {fmt(next)} MMK
              {exceeds ? " (exceeds sub balance)" : ""}
              {exceedsMaster ? " (exceeds your float)" : ""}
            </p>
          ) : null}

          <label className="block">
            <span className="mb-1 block text-[0.7rem] font-semibold tracking-[0.12em] text-[#d4af37]">
              NOTE (OPTIONAL)
            </span>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-md border border-[#3a3220] bg-[#101010] px-3 py-2.5 text-sm text-[#f5efe0]"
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
              disabled={busy || !isValid || exceeds || exceedsMaster}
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
