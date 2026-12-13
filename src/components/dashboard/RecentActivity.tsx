"use client";

import { useState } from "react";
import { DataTable, type DataColumn } from "@/components/table/DataTable";
import {
  useGetActivityQuery,
  type ActivityItem,
} from "@/store/api/agentApi";

const STATUS_CLASS: Record<string, string> = {
  Bet: "bg-[rgba(60,50,20,0.55)] text-[#e8c547] border-[#d4af37]/35",
  Lose: "bg-[rgba(90,40,40,0.35)] text-[#ffb4b4] border-[#e74c3c]/40",
  Win: "bg-[rgba(22,90,50,0.35)] text-[#7dffa3] border-[#2ecc71]/50",
  "Rolled back": "bg-[rgba(90,40,40,0.45)] text-[#ffb4b4] border-[#e74c3c]/40",
};

function formatTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function formatMmk(value: string) {
  const n = Number(value);
  if (Number.isNaN(n)) return value;
  return n.toLocaleString("en-US", {
    maximumFractionDigits: 0,
  });
}

function activityLabel(row: ActivityItem) {
  if (row.activity) return row.activity;
  return row.kind === "Lose" ? "Bet" : row.kind;
}

function statusLabel(row: ActivityItem): string | null {
  if (row.statusLabel) return row.statusLabel;
  if (row.status === "rolled_back") return "Rolled back";
  if (row.kind === "Win" || row.activity === "Win") return "Win";
  return null;
}

const COLUMNS: DataColumn<ActivityItem>[] = [
  {
    key: "createdAt",
    header: "TIME",
    className: "whitespace-nowrap",
    render: (row) => (
      <span className="tabular-nums text-[#a89a78]">{formatTime(row.createdAt)}</span>
    ),
  },
  {
    key: "username",
    header: "PLAYER",
    render: (row) => (
      <span className="inline-flex items-center gap-2">
        <span className="flex size-6 items-center justify-center rounded-full bg-[#1a160c] text-[0.55rem] font-bold text-[#d4af37]">
          {row.username.slice(-2).toUpperCase()}
        </span>
        {row.username}
      </span>
    ),
  },
  {
    key: "activity",
    header: "ACTIVITY",
    render: (row) => (
      <span className="text-[#d4af37]">{activityLabel(row)}</span>
    ),
  },
  {
    key: "gameId",
    header: "GAME",
    render: (row) => (
      <span className="text-[#c5bba3]">
        {row.gameId != null ? String(row.gameId) : "—"}
      </span>
    ),
  },
  {
    key: "amountMmk",
    header: "AMOUNT",
    className: "whitespace-nowrap",
    render: (row) => (
      <span className="font-semibold tabular-nums text-[#e8c547]">
        {formatMmk(row.amountMmk)}{" "}
        <span className="text-[0.68rem] font-normal text-[#8a8070]">MMK</span>
      </span>
    ),
  },
  {
    key: "statusLabel",
    header: "STATUS",
    render: (row) => {
      const label = statusLabel(row);
      if (!label) return <span className="text-[#5a5248]">—</span>;
      return (
        <span
          className={`inline-flex rounded-md border px-2 py-0.5 text-[0.62rem] font-semibold tracking-wide ${
            STATUS_CLASS[label] ??
            "bg-[#1a160c] text-[#c5bba3] border-[#3a3220]"
          }`}
        >
          {label}
        </span>
      );
    },
  },
];

export function RecentActivity() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const { data, isLoading, isError, isFetching, refetch } = useGetActivityQuery({
    page,
    limit,
  });

  const rows = data?.items ?? [];
  const total = data?.total ?? 0;

  return (
    <section className="sd-dash-card flex min-h-[70vh] w-full flex-col rounded-xl border border-[#2f291c] bg-[#101010]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2a2418] px-4 py-3">
        <h2 className="text-[0.72rem] font-bold tracking-[0.18em] text-[#e8c547]">
          RECENT ACTIVITY
        </h2>
        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#3a3220] bg-[#161616] px-2.5 py-1 text-[0.65rem] text-[#c5bba3] hover:border-[#d4af37]/50"
        >
          {isFetching ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      <DataTable
        columns={COLUMNS}
        rows={isError ? [] : rows}
        rowKey={(row) => row.id}
        loading={isLoading}
        loadingText="Loading activity…"
        emptyText="No bet / win activity yet."
        errorText={
          isError ? "Could not load activity. Check agent login / API." : null
        }
        tone="muted"
        framed={false}
        fill
        page={page}
        limit={limit}
        total={total}
        onPageChange={setPage}
        onLimitChange={setLimit}
        footerNote={isFetching ? "Updating…" : null}
      />
    </section>
  );
}
