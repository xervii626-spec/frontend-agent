"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  PlayersToolbar,
  type StatusFilter,
} from "@/components/players/PlayersToolbar";
import { PlayersTable } from "@/components/players/PlayersTable";
import { AdjustBalanceModal } from "@/components/players/AdjustBalanceModal";
import {
  PlayerFormModal,
  type PlayerFormValues,
} from "@/components/players/PlayerFormModal";
import {
  mapAgentPlayerToRow,
  type PlayerRow,
} from "@/components/players/players-data";
import { extractApiError } from "@/lib/extractApiError";
import {
  useAdjustBalanceMutation,
  useCreatePlayerMutation,
  useGetPlayersQuery,
  useGetPaymentRateQuery,
  useUpdatePlayerMutation,
} from "@/store/api/agentApi";
import { useAppSelector } from "@/store/hooks";

export default function AgentPlayersPage() {
  const role = useAppSelector((s) => s.auth.agent?.role);
  const isMaster = role === "master_agent";

  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [adjustTarget, setAdjustTarget] = useState<PlayerRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<PlayerRow | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(id);
  }, [query]);

  const blockedParam =
    statusFilter === "Blocked"
      ? ("true" as const)
      : statusFilter === "Active"
        ? ("false" as const)
        : undefined;

  const listArgs = {
    search: debouncedQuery || undefined,
    blocked: blockedParam,
    page,
    limit,
  };

  const { data, isFetching, isLoading, isError, error, refetch } =
    useGetPlayersQuery(listArgs);
  const { data: rateData } = useGetPaymentRateQuery();
  const mmkPerUsd = Number(rateData?.mmkPerUsd || 4500);

  const [createPlayer, { isLoading: creating }] = useCreatePlayerMutation();
  const [updatePlayer, { isLoading: updating }] = useUpdatePlayerMutation();
  const [adjustBalance, { isLoading: adjusting }] = useAdjustBalanceMutation();

  const players = useMemo(
    () => (data?.items ?? []).map(mapAgentPlayerToRow),
    [data],
  );
  const total = data?.total ?? 0;

  const onAdjust = useCallback((player: PlayerRow) => {
    setAdjustTarget(player);
  }, []);

  const onEdit = useCallback((player: PlayerRow) => {
    setEditTarget(player);
  }, []);

  async function onAdjustSubmit(input: {
    direction: "credit" | "debit";
    amount: string;
    note?: string;
  }) {
    if (!adjustTarget) return;
    setActionError(null);
    try {
      await adjustBalance({
        id: adjustTarget.id,
        direction: input.direction,
        amount: input.amount,
        note: input.note,
      }).unwrap();
    } catch (err) {
      setActionError(extractApiError(err, "Adjust balance failed."));
      throw err;
    }
  }

  async function onFormSubmit(values: PlayerFormValues) {
    setActionError(null);
    if (editTarget) {
      await updatePlayer({
        id: editTarget.id,
        username: values.username,
        nickname: values.nickname,
        password: values.password || undefined,
        country: values.country || undefined,
      }).unwrap();
      setEditTarget(null);
      return;
    }
    await createPlayer({
      username: values.username,
      nickname: values.nickname,
      password: values.password,
      country: values.country,
    }).unwrap();
    setPage(1);
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-[family-name:var(--font-cinzel)] text-[1.75rem] font-semibold tracking-[0.14em] text-[#e8c547]">
          PLAYERS
        </h2>
        <div className="mt-2 h-px max-w-[140px] bg-gradient-to-r from-[#d4af37] via-[#d4af37]/70 to-transparent" />
        <p className="mt-2 text-sm text-[#9a9280]">
          {isMaster
            ? "Your downline · adjust balance or approve player payments"
            : "Your players · approve deposit / withdraw in Payments"}
          {typeof data?.total === "number" ? ` · ${data.total} total` : ""}
          {isFetching ? " · refreshing…" : ""}
        </p>
      </div>

      <PlayersToolbar
        query={query}
        onQueryChange={setQuery}
        statusFilter={statusFilter}
        onStatusFilterChange={(next) => {
          setStatusFilter(next);
          setPage(1);
        }}
        onCreate={() => setFormOpen(true)}
      />

      {actionError ? (
        <p className="rounded-lg border border-[#e74c3c]/40 bg-[rgba(120,30,30,0.25)] px-3 py-2 text-sm text-[#ff8f8f]">
          {actionError}
        </p>
      ) : null}

      {isError && players.length === 0 ? (
        <div className="rounded-xl border border-[#e74c3c]/40 bg-[rgba(120,30,30,0.2)] px-4 py-6 text-center">
          <p className="text-sm text-[#ff8f8f]">
            {extractApiError(error, "Could not load players.")}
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
        <PlayersTable
          players={players}
          mmkPerUsd={mmkPerUsd}
          loading={isLoading && players.length === 0}
          canAdjust={isMaster}
          page={page}
          limit={limit}
          total={total}
          onPageChange={setPage}
          onLimitChange={(next) => {
            setLimit(next);
            setPage(1);
          }}
          onAdjust={onAdjust}
          onEdit={onEdit}
        />
      )}

      {adjustTarget ? (
        <AdjustBalanceModal
          player={adjustTarget}
          mmkPerUsd={mmkPerUsd}
          busy={adjusting}
          onClose={() => setAdjustTarget(null)}
          onSubmit={onAdjustSubmit}
        />
      ) : null}

      {formOpen ? (
        <PlayerFormModal
          busy={creating}
          onClose={() => setFormOpen(false)}
          onSubmit={onFormSubmit}
        />
      ) : null}

      {editTarget ? (
        <PlayerFormModal
          busy={updating}
          initial={{
            username: editTarget.username,
            nickname: editTarget.nick,
            country: editTarget.country,
          }}
          onClose={() => setEditTarget(null)}
          onSubmit={onFormSubmit}
        />
      ) : null}
    </div>
  );
}
