"use client";

import { useEffect, useMemo, useState } from "react";
import { DataTable, type DataColumn } from "@/components/table/DataTable";
import { extractApiError } from "@/lib/extractApiError";
import { useAppSelector } from "@/store/hooks";
import {
  useGetAgentSummariesQuery,
  useGetSubAgentsQuery,
} from "@/store/api/agentApi";

type Period = "day" | "week" | "month";

type Row = {
  periodKey: string;
  label: string;
  totalBetMmk: string;
  totalWinMmk: string;
  agentResultMmk: string;
  totalFeeMmk: string;
  betCount: number;
  winCount: number;
  depositCount: number;
};

const PERIODS: { id: Period; label: string }[] = [
  { id: "day", label: "DAILY" },
  { id: "week", label: "WEEKLY" },
  { id: "month", label: "MONTHLY" },
];

/** Monday — used as min so step=7 only enables Mondays in the calendar. */
const WEEK_MIN_MONDAY = "2020-01-06";

function mondayOf(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const utc = Date.UTC(y, m - 1, d, 12);
  const day = new Date(utc).getUTCDay() || 7; // Mon=1 … Sun=7
  const mon = new Date(utc - (day - 1) * 86_400_000);
  const yy = mon.getUTCFullYear();
  const mm = String(mon.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(mon.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function isMonday(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay() === 1;
}

export default function AgentSummariesPage() {
  const role = useAppSelector((s) => s.auth.agent?.role);
  const isMaster = role === "master_agent";
  const [period, setPeriod] = useState<Period>("day");
  const [date, setDate] = useState("");
  const [appliedDate, setAppliedDate] = useState<string | undefined>();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [dateError, setDateError] = useState<string | null>(null);
  const [subId, setSubId] = useState<number | null>(null);

  const { data: subsData } = useGetSubAgentsQuery(undefined, {
    skip: !isMaster,
  });
  const subs = subsData?.items ?? [];

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetAgentSummariesQuery(
      {
        period,
        date: appliedDate,
        agentId: isMaster ? (subId ?? undefined) : undefined,
        page: appliedDate ? 1 : page,
        limit: appliedDate ? 1 : limit,
      },
      { skip: !role },
    );

  useEffect(() => {
    setPage(1);
  }, [period, appliedDate, subId]);

  const columns = useMemo<DataColumn<Row>[]>(() => {
    const cols: DataColumn<Row>[] = [
      {
        key: "label",
        header: "PERIOD",
        render: (row) => (
          <span className="text-sm text-[#f5efe0]">{row.label}</span>
        ),
      },
      {
        key: "bet",
        header: "BET MMK",
        render: (row) => (
          <span className="tabular-nums text-sm">{fmt(row.totalBetMmk)}</span>
        ),
      },
      {
        key: "win",
        header: "WIN MMK",
        render: (row) => (
          <span className="tabular-nums text-sm">{fmt(row.totalWinMmk)}</span>
        ),
      },
    ];

    // Master only: own/downline result + fees. Sub-agents see bet/win counts only.
    if (isMaster) {
      cols.push(
        {
          key: "result",
          header: "RESULT",
          render: (row) => (
            <span className="tabular-nums text-sm font-semibold text-[#e8c547]">
              {fmt(row.agentResultMmk)}
            </span>
          ),
        },
        {
          key: "fees",
          header: "FEES MMK",
          render: (row) => (
            <span className="tabular-nums text-sm">{fmt(row.totalFeeMmk)}</span>
          ),
        },
      );
    }

    cols.push({
      key: "counts",
      header: "B / W / D",
      render: (row) => (
        <span className="tabular-nums text-xs text-[#9a9280]">
          {row.betCount}/{row.winCount}/{row.depositCount}
        </span>
      ),
    });

    return cols;
  }, [isMaster]);

  function onDateChange(raw: string) {
    setDateError(null);
    if (!raw) {
      setDate("");
      return;
    }
    if (period === "week") {
      setDate(mondayOf(raw));
      return;
    }
    if (period === "month") {
      setDate(raw.slice(0, 7));
      return;
    }
    setDate(raw);
  }

  function applyDate() {
    if (!date) return;
    if (period === "week") {
      const mon = mondayOf(date);
      if (!isMonday(mon)) {
        setDateError("Weekly: pick a Monday (week start)");
        return;
      }
      setDate(mon);
      setDateError(null);
      setAppliedDate(mon); // API returns that Mon→Sun week
      return;
    }
    if (period === "month") {
      const month = date.slice(0, 7);
      setDate(month);
      setDateError(null);
      setAppliedDate(`${month}-01`); // API returns that full month
      return;
    }
    setDateError(null);
    setAppliedDate(date);
  }

  function clearDate() {
    setDate("");
    setAppliedDate(undefined);
    setDateError(null);
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-[family-name:var(--font-cinzel)] text-[1.5rem] font-semibold tracking-[0.14em] text-[#e8c547]">
          SUMMARIES
        </h2>
        <p className="mt-1 text-sm text-[#9a9280]">
          {isMaster
            ? "Downline win/lose + fees · Asia/Yangon"
            : "Your players · Asia/Yangon"}
          {isFetching ? " · refreshing…" : ""}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              clearDate();
              setPeriod(p.id);
            }}
            className={`rounded-lg px-3 py-2 text-[0.7rem] font-semibold tracking-[0.12em] ${
              period === p.id && !appliedDate
                ? "bg-[#d4af37] text-[#1a1205]"
                : "border border-[#2a2418] text-[#c4b48a] hover:text-[#e8c547]"
            }`}
          >
            {p.label}
          </button>
        ))}

        <input
          type={period === "month" ? "month" : "date"}
          value={date}
          min={period === "week" ? WEEK_MIN_MONDAY : undefined}
          step={period === "week" ? 7 : undefined}
          onChange={(e) => onDateChange(e.target.value)}
          className="rounded-lg border border-[#2a2418] bg-[#0a100c] px-2.5 py-2 text-sm text-[#f5efe0] outline-none focus:border-[#d4af37]/50 [color-scheme:dark]"
          title={
            period === "week"
              ? "Mondays only — shows that week"
              : period === "month"
                ? "Pick a month — shows that month"
                : undefined
          }
        />
        <button
          type="button"
          disabled={!date}
          onClick={applyDate}
          className="rounded-lg border border-[#d4af37]/45 px-3 py-2 text-[0.7rem] font-semibold tracking-[0.12em] text-[#e8c547] hover:bg-[#d4af37]/15 disabled:opacity-40"
        >
          APPLY
        </button>
        {appliedDate ? (
          <button
            type="button"
            onClick={clearDate}
            className="rounded-lg border border-[#2a2418] px-3 py-2 text-[0.7rem] font-semibold tracking-[0.12em] text-[#c4b48a]"
          >
            CLEAR
          </button>
        ) : null}

        {isMaster ? (
          <select
            value={subId ?? ""}
            onChange={(e) =>
              setSubId(e.target.value ? Number(e.target.value) : null)
            }
            className="rounded-lg border border-[#2a2418] bg-[#0a100c] px-2.5 py-2 text-sm text-[#f5efe0] outline-none focus:border-[#d4af37]/50"
          >
            <option value="">All downline</option>
            {subs.map((s) => (
              <option key={s.id} value={s.id}>
                {s.displayName || s.username}
              </option>
            ))}
          </select>
        ) : null}

        {period === "week" ? (
          <p className="w-full text-[0.72rem] text-[#9a9280]">
            Weekly: Mondays only · shows Mon→Sun for the chosen week
          </p>
        ) : null}
        {period === "month" ? (
          <p className="w-full text-[0.72rem] text-[#9a9280]">
            Monthly: pick a month · shows that full month
          </p>
        ) : null}

        {dateError ? (
          <p className="w-full text-sm text-[#ff8f8f]">{dateError}</p>
        ) : null}
      </div>

      <DataTable
        columns={columns}
        rows={(data?.items as Row[] | undefined) ?? []}
        rowKey={(r) => r.periodKey}
        loading={isLoading && !data}
        errorText={
          isError ? extractApiError(error, "Could not load summaries.") : null
        }
        page={data?.page ?? page}
        limit={data?.limit ?? limit}
        total={data?.total ?? 0}
        onPageChange={setPage}
        onLimitChange={(n) => {
          setLimit(n);
          setPage(1);
        }}
        showPagination={!appliedDate}
        footerNote={
          <button
            type="button"
            onClick={() => refetch()}
            className="text-xs text-[#d4af37] hover:underline"
          >
            Refresh
          </button>
        }
      />
    </div>
  );
}

function fmt(v: string) {
  const n = Number(v);
  if (!Number.isFinite(n)) return v;
  return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}
