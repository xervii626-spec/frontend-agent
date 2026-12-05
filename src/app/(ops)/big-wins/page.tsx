"use client";

import { useMemo, useState } from "react";
import { DataTable, type DataColumn } from "@/components/table/DataTable";
import {
  BigWinDetailModal,
  type BigWinDetail,
} from "@/components/big-wins/BigWinDetailModal";
import { useServerInfiniteList } from "@/hooks/useServerInfiniteList";
import { extractApiError } from "@/lib/extractApiError";
import { useGetAgentBigWinsQuery } from "@/store/api/agentApi";

type AgentBigWinRow = {
  id: number;
  playerId: number;
  username: string;
  nickname: string;
  amountUsd: string;
  amountMmk: string;
  rateUsed?: string;
  gameId: number | null;
  gameName?: string | null;
  gameLabel?: string | null;
  agentId?: number | null;
  createdAt: string;
};

function fmt(value: string, digits = 2) {
  const n = Number(value);
  if (!Number.isFinite(n)) return value;
  return n.toLocaleString("en-US", { maximumFractionDigits: digits });
}

export default function AgentBigWinsPage() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [detail, setDetail] = useState<BigWinDetail | null>(null);
  const filterKey = String(limit);
  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetAgentBigWinsQuery({ page, limit });

  const pageItems = useMemo(
    () => (data?.items ?? []) as AgentBigWinRow[],
    [data],
  );
  const { rows, total, hasMore, loadMore } = useServerInfiniteList({
    pageItems,
    total: data?.total,
    page,
    setPage,
    filterKey,
    isFetching,
  });

  const columns: DataColumn<AgentBigWinRow>[] = [
    {
      key: "createdAt",
      header: "TIME",
      render: (r) => (
        <span className="text-sm text-[#c5bba3]">
          {new Date(r.createdAt).toLocaleString("en-GB")}
        </span>
      ),
    },
    {
      key: "player",
      header: "PLAYER",
      render: (r) => (
        <div className="text-sm text-[#f5efe0]">
          <p>{r.nickname || r.username}</p>
          <p className="text-[0.72rem] text-[#8a8070]">@{r.username}</p>
        </div>
      ),
    },
    {
      key: "game",
      header: "GAME",
      render: (r) => (
        <span className="text-sm text-[#c5bba3]">
          {r.gameName ||
            r.gameLabel ||
            (r.gameId != null ? `Game #${r.gameId}` : "—")}
        </span>
      ),
    },
    {
      key: "winMmk",
      header: "WIN MMK",
      render: (r) => (
        <span className="text-sm font-semibold tabular-nums text-[#e8c547]">
          {fmt(r.amountMmk, 0)}
        </span>
      ),
    },
    {
      key: "winUsd",
      header: "WIN USD",
      render: (r) => (
        <span className="text-sm tabular-nums text-[#f5efe0]">
          {fmt(r.amountUsd, 4)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "DETAIL",
      align: "center",
      render: (r) => (
        <button
          type="button"
          onClick={() => setDetail(r)}
          className="inline-flex h-8 items-center rounded-md border border-[#d4af37]/45 px-2.5 text-[0.72rem] font-bold text-[#e8c547] transition hover:border-[#d4af37]/70 hover:bg-[rgba(120,90,20,0.25)]"
        >
          View
        </button>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-cinzel)] text-[1.5rem] font-semibold tracking-[0.14em] text-[#e8c547]">
            BIG WINS
          </h2>
          <p className="mt-1 text-sm text-[#9a9280]">
            History for your related players · who, game, amount
            {typeof data?.total === "number" ? ` · ${data.total} total` : ""}
            {isFetching ? " · refreshing…" : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setPage(1);
            void refetch();
          }}
          className="rounded-md border border-[#d4af37]/35 px-3 py-2 text-[0.7rem] font-semibold tracking-[0.1em] text-[#e8c547]"
        >
          REFRESH
        </button>
      </div>

      {isError && rows.length === 0 ? (
        <div className="rounded-xl border border-[#e74c3c]/40 bg-[rgba(120,30,30,0.2)] px-4 py-6 text-center">
          <p className="text-sm text-[#ff8f8f]">
            {extractApiError(error, "Could not load big wins.")}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 rounded-md border border-[#d4af37]/50 px-3 py-1.5 text-xs font-semibold text-[#e8c547]"
          >
            Retry
          </button>
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => r.id}
          loading={isLoading && rows.length === 0}
          loadingMore={isFetching && page > 1}
          loadingText="Loading big wins…"
          emptyText="No big-win events yet."
          minWidthClass="min-w-[820px]"
          page={page}
          limit={limit}
          total={total}
          onPageChange={setPage}
          onLimitChange={(next) => {
            setLimit(next);
            setPage(1);
          }}
          infinite
          hasMore={hasMore}
          onLoadMore={loadMore}
        />
      )}

      {detail ? (
        <BigWinDetailModal win={detail} onClose={() => setDetail(null)} />
      ) : null}
    </div>
  );
}
