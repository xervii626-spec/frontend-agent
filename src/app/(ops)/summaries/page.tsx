"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DataTable, type DataColumn } from "@/components/table/DataTable";
import { extractApiError } from "@/lib/extractApiError";
import { useAppSelector } from "@/store/hooks";
import { useGetAgentSummariesQuery } from "@/store/api/agentApi";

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

function isMonday(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay() === 1;
}

export default function AgentSummariesPage() {
  const router = useRouter();
  const role = useAppSelector((s) => s.auth.agent?.role);
  const [period, setPeriod] = useState<Period>("day");
  const [date, setDate] = useState("");
  const [appliedDate, setAppliedDate] = useState<string | undefined>();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [dateError, setDateError] = useState<string | null>(null);

  useEffect(() => {
    if (role && role !== "master_agent") {
      router.replace("/dashboard");
    }
  }, [role, router]);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetAgentSummariesQuery(
      {
        period,
        date: appliedDate,
        page: appliedDate ? 1 : page,
        limit: appliedDate ? 1 : limit,
      },
      { skip: role !== "master_agent" },
    );

  useEffect(() => {
    setPage(1);
  }, [period, appliedDate]);

  const columns = useMemo<DataColumn<Row>[]>(
    () => [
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
      {
        key: "counts",
        header: "B / W / D",
        render: (row) => (
          <span className="tabular-nums text-xs text-[#9a9280]">
            {row.betCount}/{row.winCount}/{row.depositCount}
          </span>
        ),
      },
    ],
    [],
  );

  function applyDate() {
    if (!date) return;
    if (period === "week" && !isMonday(date)) {
      setDateError("Weekly: choose a Monday");
      return;
    }
    setDateError(null);
    setAppliedDate(period === "month" ? `${date.slice(0, 7)}-01` : date);
  }

  function clearDate() {
    setDate("");
    setAppliedDate(undefined);
    setDateError(null);
  }

  if (role && role !== "master_agent") return null;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-[family-name:var(--font-cinzel)] text-[1.5rem] font-semibold tracking-[0.14em] text-[#e8c547]">
          SUMMARIES
        </h2>
        <p className="mt-1 text-sm text-[#9a9280]">
          Downline win/lose + fees · Asia/Yangon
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
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-lg border border-[#2a2418] bg-[#0a100c] px-2.5 py-2 text-sm text-[#f5efe0] outline-none focus:border-[#d4af37]/50 [color-scheme:dark]"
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

