"use client";

import { useMemo } from "react";
import { DataTable, type DataColumn } from "@/components/table/DataTable";
import type { PlayerRow, PlayerStatus } from "./players-data";

type PlayersTableProps = {
  players: PlayerRow[];
  mmkPerUsd?: number;
  loading?: boolean;
  loadingMore?: boolean;
  busyId?: number | null;
  canAdjust?: boolean;
  page: number;
  limit: number;
  total: number;
  hasMore?: boolean;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  onLoadMore?: () => void;
  onAdjust?: (player: PlayerRow) => void;
  onEdit?: (player: PlayerRow) => void;
};

const STATUS_CLASS: Record<PlayerStatus, string> = {
  Active:
    "border-[#2ecc71]/40 bg-[rgba(22,90,50,0.4)] text-[#7dffa3]",
  Blocked:
    "border-[#e74c3c]/45 bg-[rgba(120,30,30,0.4)] text-[#ff8f8f]",
};

function formatMmk(usd: number, rate: number) {
  return (usd * rate).toLocaleString("en-US", {
    maximumFractionDigits: 0,
  });
}

export function PlayersTable({
  players,
  mmkPerUsd = 4500,
  loading,
  loadingMore,
  busyId,
  canAdjust = false,
  page,
  limit,
  total,
  hasMore = false,
  onPageChange,
  onLimitChange,
  onLoadMore,
  onAdjust,
  onEdit,
}: PlayersTableProps) {
  const columns = useMemo<DataColumn<PlayerRow>[]>(
    () => [
      {
        key: "username",
        header: "USER",
        render: (p) => (
          <p className="truncate text-sm font-semibold text-[#f5efe0]">
            {p.username}
          </p>
        ),
      },
      {
        key: "nick",
        header: "NICK",
        render: (p) => (
          <span className="text-sm text-[#e8e0d0]">{p.nick}</span>
        ),
      },
      {
        key: "registered",
        header: "CREATED",
        render: (p) => (
          <span className="text-sm tabular-nums text-[#c5bba3]">
            {p.registered}
          </span>
        ),
      },
      {
        key: "balance",
        header: "BALANCE",
        render: (p) => (
          <p className="text-sm font-semibold tabular-nums text-[#e8c547]">
            {formatMmk(p.balanceUsd, mmkPerUsd)}{" "}
            <span className="text-[0.65rem] font-normal text-[#8a8070]">
              MMK
            </span>
          </p>
        ),
      },
      {
        key: "status",
        header: "STATUS",
        render: (p) => (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.68rem] font-semibold ${STATUS_CLASS[p.status]}`}
          >
            <span
              className={`size-1.5 rounded-full ${
                p.status === "Active" ? "bg-[#2ecc71]" : "bg-[#e74c3c]"
              }`}
              aria-hidden
            />
            {p.status}
          </span>
        ),
      },
      {
        key: "actions",
        header: "ACTIONS",
        align: "center",
        render: (p) => (
          <div className="flex items-center justify-center gap-1.5">
            <button
              type="button"
              aria-label="Edit player"
              title="Edit player"
              disabled={busyId === p.id}
              onClick={() => onEdit?.(p)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#d4af37]/45 px-2.5 text-[0.72rem] font-bold text-[#e8c547] transition hover:border-[#d4af37]/70 hover:bg-[rgba(120,90,20,0.25)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <EditIcon />
              Edit
            </button>
            {canAdjust ? (
              <button
                type="button"
                aria-label="Adjust balance"
                title="Adjust balance"
                disabled={busyId === p.id}
                onClick={() => onAdjust?.(p)}
                className="inline-flex size-8 items-center justify-center rounded-md border border-[#d4af37]/35 text-[#e8c547] transition hover:border-[#d4af37]/7 hover:bg-[rgba(120,90,20,0.25)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <AdjustIcon />
              </button>
            ) : (
              <span className="text-[0.68rem] text-[#8a8070]">Use Payments</span>
            )}
          </div>
        ),
      },
    ],
    [busyId, canAdjust, mmkPerUsd, onAdjust, onEdit],
  );

  const useInfinite = Boolean(onLoadMore);

  return (
    <DataTable
      columns={columns}
      rows={players}
      rowKey={(player) => player.id}
      loading={loading}
      loadingMore={loadingMore}
      loadingText="Loading players…"
      emptyText="No players match your filters."
      minWidthClass="min-w-[720px]"
      page={page}
      limit={limit}
      total={total}
      onPageChange={onPageChange}
      onLimitChange={onLimitChange}
      infinite={useInfinite}
      hasMore={hasMore}
      onLoadMore={onLoadMore}
    />
  );
}

function AdjustIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M16.5 4.5 19.5 7.5 9 18l-4.2 1.2L6 15 16.5 4.5Z" />
      <path d="m14.5 6.5 3 3" />
    </svg>
  );
}
