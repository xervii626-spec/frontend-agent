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
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [appliedStart, setAppliedStart] = useState<string | undefined>();
  const [appliedEnd, setAppliedEnd] = useState<string | undefined>();
  const [visible, setVisible] = useState(true);

  const customActive = Boolean(appliedStart);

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
      customActive
        ? {
            metric,
            startDate: appliedStart,
            endDate: appliedEnd,
            limit: 50,
          }
        : { metric, period, limit: 50 },
      { pollingInterval: visible ? 60_000 : 0 },
    );

  const page = useClientPage(data?.items ?? [], 20);

  useEffect(() => {
    page.setPage(1);
  }, [metric, period, appliedStart, appliedEnd]);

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

  function applyCustomRange() {
    if (!startDate) return;
    setAppliedStart(startDate);
    setAppliedEnd(endDate || startDate);
  }

  function clearCustomRange() {
    setStartDate("");
    setEndDate("");
    setAppliedStart(undefined);
    setAppliedEnd(undefined);
  }

  function selectPreset(id: Period) {
    clearCustomRange();
    setPeriod(id);
  }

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
            onClick={() => selectPreset(p.id)}
            className={`rounded-lg px-3 py-2 text-[0.7rem] font-semibold tracking-[0.12em] ${
              !customActive && period === p.id
                ? "bg-[#d4af37] text-[#1a1205]"
                : "border border-[#2a2418] text-[#c4b48a] hover:text-[#e8c547]"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-[#2a2418] bg-[#0c140f]/60 px-3 py-3">
        <label className="flex flex-col gap-1 text-[0.65rem] font-semibold tracking-[0.12em] text-[#9a9280]">
          START
          <span className="relative inline-flex items-center">
            <CalendarIcon className="pointer-events-none absolute left-2.5 size-[15px] text-[#d4af37]" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="min-w-[11.5rem] rounded-lg border border-[#2a2418] bg-[#0a100c] py-2 pl-9 pr-2.5 text-sm text-[#f5efe0] outline-none focus:border-[#d4af37]/50 [color-scheme:dark]"
            />
          </span>
        </label>
        <label className="flex flex-col gap-1 text-[0.65rem] font-semibold tracking-[0.12em] text-[#9a9280]">
          END (optional)
          <span className="relative inline-flex items-center">
            <CalendarIcon className="pointer-events-none absolute left-2.5 size-[15px] text-[#d4af37]" />
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => setEndDate(e.target.value)}
              className="min-w-[11.5rem] rounded-lg border border-[#2a2418] bg-[#0a100c] py-2 pl-9 pr-2.5 text-sm text-[#f5efe0] outline-none focus:border-[#d4af37]/50 [color-scheme:dark]"
            />
          </span>
        </label>
        <button
          type="button"
          disabled={!startDate}
          onClick={applyCustomRange}
          className={`rounded-lg px-3 py-2 text-[0.7rem] font-semibold tracking-[0.12em] ${
            customActive
              ? "bg-[#d4af37] text-[#1a1205]"
              : "border border-[#d4af37]/45 text-[#e8c547] hover:bg-[#d4af37]/15 disabled:opacity-40"
          }`}
        >
          APPLY RANGE
        </button>
        {customActive ? (
          <button
            type="button"
            onClick={clearCustomRange}
            className="rounded-lg border border-[#2a2418] px-3 py-2 text-[0.7rem] font-semibold tracking-[0.12em] text-[#9a9280] hover:text-[#e8c547]"
          >
            CLEAR
          </button>
        ) : null}
        <p className="w-full text-[0.7rem] text-[#6f6658]">
          No end date = that start day only. Max 92 days. Uses Yangon calendar
          day rollups.
        </p>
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

function CalendarIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.2" />
      <path d="M8 3.5v3.5M16 3.5v3.5M3.5 10h17" />
    </svg>
  );
}
