"use client";

import { useGetSummaryQuery } from "@/store/api/agentApi";
import { useNavTransition } from "@/components/layout/NavTransition";

export function DashboardStats() {
  const { navigate } = useNavTransition();
  const { data: summary, isLoading, isError, refetch } = useGetSummaryQuery();

  const rate = summary?.mmkPerUsd
    ? Number(summary.mmkPerUsd).toLocaleString("en-US", {
        maximumFractionDigits: 2,
      })
    : "—";

  if (isError && !summary) {
    return (
      <div className="rounded-lg border border-[#e74c3c]/40 bg-[rgba(120,30,30,0.2)] px-3 py-3 text-center">
        <p className="text-sm text-[#ff8f8f]">Could not load dashboard stats.</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-2 rounded-md border border-[#d4af37]/50 px-3 py-1 text-xs font-semibold text-[#e8c547]"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      <button
        type="button"
        className="block w-full text-left"
        onClick={() => navigate("/players")}
      >
        <StatChip
          label="TOTAL PLAYERS"
          value={
            isLoading && !summary
              ? "…"
              : summary
                ? String(summary.playerCount)
                : "—"
          }
          hint="Your downline"
        />
      </button>
      <button
        type="button"
        className="block w-full text-left"
        onClick={() => navigate("/player-payments")}
      >
        <StatChip
          label="PENDING DEPOSIT"
          value={
            isLoading && !summary
              ? "…"
              : summary
                ? String(summary.pendingDeposits ?? 0)
                : "—"
          }
          hint="Awaiting review"
          accent="gold"
        />
      </button>
      <button
        type="button"
        className="block w-full text-left"
        onClick={() => navigate("/player-payments")}
      >
        <StatChip
          label="PENDING WITHDRAW"
          value={
            isLoading && !summary
              ? "…"
              : summary
                ? String(summary.pendingWithdrawals ?? 0)
                : "—"
          }
          hint="Awaiting review"
          accent="gold"
        />
      </button>
      <StatChip
        label="RATE"
        value={rate === "—" ? "—" : `1 USD = ${rate} MMK`}
        hint="FX setting"
      />
    </div>
  );
}

function StatChip({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string;
  hint: string;
  accent?: "gold";
}) {
  return (
    <div className="rounded-lg border border-[#2f291c] bg-[#101010] px-3 py-2.5 transition hover:border-[#d4af37]/35">
      <p className="text-[0.55rem] font-semibold tracking-[0.14em] text-[#8a8070]">
        {label}
      </p>
      <p
        className={`mt-1 truncate font-[family-name:var(--font-cinzel)] text-[1.05rem] font-semibold tabular-nums ${
          accent === "gold" ? "text-[#e8c547]" : "text-[#f5efe0]"
        }`}
      >
        {value}
      </p>
      <p className="mt-0.5 text-[0.62rem] text-[#5c5344]">{hint}</p>
    </div>
  );
}
