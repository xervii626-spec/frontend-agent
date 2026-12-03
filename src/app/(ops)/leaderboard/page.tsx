"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DataTable,
  useClientPage,
  type DataColumn,
} from "@/components/table/DataTable";
import { useGetAgentLeaderboardQuery } from "@/store/api/agentApi";
import { extractApiError } from "@/lib/extractApiError";

type Metric = "win" | "bet" | "net" | "biggest";
type Period = "day" | "week" | "all";

type LeaderboardRow = {
  rank: number;
  playerId?: number;
  displayName: string;
  username?: string;
  valueUsd: string;
  valueMmk: string;
};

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
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    function onVis() {
      setVisible(document.visibilityState === "visible");
    }
    onVis();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetAgentLeaderboardQuery(
      { metric, period, limit: 50 },
      { pollingInterval: visible ? 60_000 : 0 },
    );

  const page = useClientPage(data?.items ?? [], 20);

  const columns = useMemo<DataColumn<LeaderboardRow>[]>(
    () => [
      {
        key: "rank",
        header: "RANK",
        render: (row) => (
          <span className="text-sm font-semibold tabular-nums text-[#e8c547]">
            {row.rank}
          </span>
        ),
      },
      {
        key: "player",
        header: "PLAYER",
        render: (row) => (
          <span className="text-sm text-[#f5efe0]">
            {row.displayName}
            {row.username ? (
              <span className="ml-2 text-[#8a8070]">@{row.username}</span>
            ) : null}
          </span>
        ),
      },
      {
        key: "valueMmk",
        header: "VALUE MMK",
        render: (row) => (
          <span className="text-sm tabular-nums text-[#f5efe0]">
            {fmt(row.valueMmk)}
          </span>
        ),
      },
    ],
    [],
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

      {isError && !data ? (
        <div className="rounded-xl border border-[#e74c3c]/40 bg-[rgba(120,30,30,0.2)] px-4 py-6 text-center">
          <p className="text-sm text-[#ff8f8f]">
            {extractApiError(error, "Could not load leaderboard.")}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 rounded-md border border-[#d4af37]/50 px-3 py-1.5 text-xs font-semibold text-[#e8c547]"
          >
            Retry
          </button>
        </div>
      ) : !isLoading || data ? (
        <div className={isFetching ? "opacity-80 transition-opacity" : ""}>
          <DataTable
            columns={columns}
            rows={page.rows}
            rowKey={(row) => `${row.rank}-${row.playerId ?? row.displayName}`}
            loading={isLoading && !data}
            emptyText="No rankings yet for this filter."
            minWidthClass="min-w-[520px]"
            page={page.page}
            limit={page.limit}
            total={page.total}
            onPageChange={page.setPage}
            onLimitChange={page.setLimit}
          />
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
