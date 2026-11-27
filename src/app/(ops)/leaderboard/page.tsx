"use client";

import { useState } from "react";
import { useGetAgentLeaderboardQuery } from "@/store/api/agentApi";

type Metric = "win" | "bet" | "net" | "biggest";
type Period = "day" | "week" | "all";

const METRICS: { id: Metric; label: string }[] = [
  { id: "win", label: "TOP WIN" },
  { id: "bet", label: "TOP BET" },
  { id: "net", label: "TOP NET" },
  { id: "biggest", label: "BIGGEST WIN" },
];

const PERIODS: { id: Period; label: string }[] = [
  { id: "day", label: "TODAY" },
  { id: "week", label: "WEEK" },
  { id: "all", label: "ALL TIME" },
];

export default function AgentLeaderboardPage() {
  const [metric, setMetric] = useState<Metric>("win");
  const [period, setPeriod] = useState<Period>("day");
  const { data, isLoading, isFetching } = useGetAgentLeaderboardQuery(
    { metric, period, limit: 50 },
    { pollingInterval: 30_000 },
  );

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-[family-name:var(--font-cinzel)] text-[1.5rem] font-semibold tracking-[0.14em] text-[#e8c547]">
          LEADERBOARD
        </h2>
        <p className="mt-1 text-sm text-[#9a9280]">
          Downline rollup · {data?.periodKey ?? "—"} · Asia/Yangon
          {isFetching ? " · refreshing…" : ""}
        </p>
      </div>

      {isLoading && !data ? (
        <div className="flex min-h-[30vh] flex-col items-center justify-center gap-3">
          <span className="size-8 animate-spin rounded-full border-2 border-[#d4af37]/25 border-t-[#d4af37]" />
          <p className="text-sm tracking-[0.16em] text-[#d4af37]">Loading…</p>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPeriod(p.id)}
            className={`rounded-lg px-3 py-2 text-[0.7rem] font-semibold tracking-[0.12em] ${
              period === p.id
                ? "bg-[#d4af37] text-[#1a1205]"
                : "border border-[#2a2418] text-[#c4b48a] hover:text-[#e8c547]"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {METRICS.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMetric(m.id)}
            className={`rounded-lg px-3 py-2 text-[0.7rem] font-semibold tracking-[0.12em] ${
              metric === m.id
                ? "border border-[#2ecc71]/45 bg-[rgba(22,90,50,0.35)] text-[#7dffa3]"
                : "border border-transparent text-[#9a9280] hover:text-[#e8c547]"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {!isLoading || data ? (
        <div
          className={`overflow-hidden rounded-xl border border-[#d4af37]/35 bg-[#0c0c0c] transition-opacity ${
            isFetching ? "opacity-80" : "opacity-100"
          }`}
        >
          <table className="w-full min-w-[520px] border-collapse text-left">
            <thead>
              <tr className="bg-[linear-gradient(180deg,#e0c56a_0%,#d4af37_55%,#b8922a_100%)] text-[#1a1204]">
                <th className="px-4 py-3 text-[0.68rem] font-extrabold tracking-[0.14em]">
                  RANK
                </th>
                <th className="px-4 py-3 text-[0.68rem] font-extrabold tracking-[0.14em]">
                  PLAYER
                </th>
                <th className="px-4 py-3 text-[0.68rem] font-extrabold tracking-[0.14em]">
                  VALUE MMK
                </th>
              </tr>
            </thead>
            <tbody>
              {(data?.items ?? []).length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-10 text-center text-sm text-[#8a8070]"
                  >
                    No rankings yet for this filter.
                  </td>
                </tr>
              ) : (
                data!.items.map((row) => (
                  <tr
                    key={`${row.rank}-${row.playerId}`}
                    className="border-t border-[#2a2418]"
                  >
                    <td className="px-4 py-3 text-sm font-semibold tabular-nums text-[#e8c547]">
                      {row.rank}
                    </td>
                    <td className="px-4 py-3 text-sm text-[#f5efe0]">
                      {row.displayName}
                      {row.username ? (
                        <span className="ml-2 text-[#8a8070]">
                          @{row.username}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-[#f5efe0]">
                      {fmt(row.valueMmk)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

function fmt(n: string) {
  const v = Number(n);
  if (!Number.isFinite(v)) return n;
  return v.toLocaleString("en-US", { maximumFractionDigits: 2 });
}
