"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DataTable,
  useClientPage,
  type DataColumn,
} from "@/components/table/DataTable";
import {
  SubAgentFormModal,
  type SubAgentFormValues,
} from "@/components/sub-agents/SubAgentFormModal";
import { AdjustSubBalanceModal } from "@/components/sub-agents/AdjustSubBalanceModal";
import { useAppSelector } from "@/store/hooks";
import {
  useAdjustSubAgentBalanceMutation,
  useCreateSubAgentMutation,
  useGetSubAgentsQuery,
  useUpdateSubAgentMutation,
} from "@/store/api/agentApi";
import { useAgentMeQuery } from "@/store/api/authApi";
import { extractApiError } from "@/lib/extractApiError";

type StatusFilter = "all" | "Active" | "Blocked";

type SubAgentRow = {
  id: number;
  username: string;
  displayName: string;
  role?: string;
  isActive: boolean;
  playerCount: number;
  createdAt?: string;
  balanceMmk: string;
};

export default function SubAgentsPage() {
  const agent = useAppSelector((s) => s.auth.agent);
  const role = agent?.role;
  const { data: me } = useAgentMeQuery(undefined, {
    skip: role !== "master_agent",
  });
  const availableBalanceMmk = me?.balanceMmk ?? agent?.balanceMmk ?? "0";
  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetSubAgentsQuery(undefined, {
      skip: role !== "master_agent",
    });
  const [createSub, { isLoading: creating }] = useCreateSubAgentMutation();
  const [updateSub, { isLoading: updating }] = useUpdateSubAgentMutation();
  const [adjustSub, { isLoading: adjusting }] =
    useAdjustSubAgentBalanceMutation();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<SubAgentRow | null>(null);
  const [adjustTarget, setAdjustTarget] = useState<SubAgentRow | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.items ?? []).filter((s) => {
      if (statusFilter === "Active" && !s.isActive) return false;
      if (statusFilter === "Blocked" && s.isActive) return false;
      if (!q) return true;
      const hay = `${s.username} ${s.displayName} #${s.id}`.toLowerCase();
      return hay.includes(q);
    });
  }, [data?.items, query, statusFilter]);

  const page = useClientPage(filtered, 20);

  useEffect(() => {
    page.setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, statusFilter]);

  const columns = useMemo<DataColumn<SubAgentRow>[]>(
    () => [
      {
        key: "username",
        header: "USER",
        render: (row) => (
          <p className="text-sm font-semibold text-[#f5efe0]">{row.username}</p>
        ),
      },
      {
        key: "displayName",
        header: "NAME",
        render: (row) => (
          <span className="text-sm text-[#e8e0d0]">{row.displayName}</span>
        ),
      },
      {
        key: "balanceMmk",
        header: "BALANCE",
        render: (row) => (
          <span className="text-sm font-semibold tabular-nums text-[#e8c547]">
            {formatMmk(row.balanceMmk)}{" "}
            <span className="text-[0.65rem] font-medium text-[#9a9280]">
              MMK
            </span>
          </span>
        ),
      },
      {
        key: "playerCount",
        header: "PLAYERS",
        render: (row) => (
          <span className="text-sm tabular-nums text-[#f5efe0]">
            {row.playerCount}
          </span>
        ),
      },
      {
        key: "createdAt",
        header: "CREATED",
        render: (row) => (
          <span className="text-sm tabular-nums text-[#c5bba3]">
            {formatCreated(row.createdAt)}
          </span>
        ),
      },
      {
        key: "status",
        header: "STATUS",
        render: (row) => (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.68rem] font-semibold ${
              row.isActive
                ? "border-[#2ecc71]/40 bg-[rgba(22,90,50,0.4)] text-[#7dffa3]"
                : "border-[#e74c3c]/45 bg-[rgba(120,30,30,0.4)] text-[#ff8f8f]"
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${
                row.isActive ? "bg-[#2ecc71]" : "bg-[#e74c3c]"
              }`}
              aria-hidden
            />
            {row.isActive ? "Active" : "Blocked"}
          </span>
        ),
      },
      {
        key: "actions",
        header: "ACTIONS",
        align: "center",
        render: (row) => (
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              aria-label="Adjust balance"
              title="Adjust balance"
              onClick={() => setAdjustTarget(row)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#d4af37]/45 px-2.5 text-[0.72rem] font-bold text-[#e8c547] transition hover:border-[#d4af37]/70 hover:bg-[rgba(120,90,20,0.25)]"
            >
              Adjust
            </button>
            <button
              type="button"
              aria-label="Edit sub-agent"
              title="Edit sub-agent"
              onClick={() => setEditTarget(row)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#d4af37]/45 px-2.5 text-[0.72rem] font-bold text-[#e8c547] transition hover:border-[#d4af37]/70 hover:bg-[rgba(120,90,20,0.25)]"
            >
              <EditIcon />
              Edit
            </button>
          </div>
        ),
      },
    ],
    [],
  );

  if (role !== "master_agent") {
    return (
      <p className="rounded-lg border border-[#e74c3c]/40 bg-[rgba(120,30,30,0.25)] px-3 py-2 text-sm text-[#ff8f8f]">
        Only Master Agents can manage Sub-Agents.
      </p>
    );
  }

  async function onFormSubmit(values: SubAgentFormValues) {
    setActionError(null);
    if (editTarget) {
      await updateSub({
        id: editTarget.id,
        username: values.username,
        displayName: values.displayName,
        password: values.password || undefined,
        isActive: values.isActive,
      }).unwrap();
      setEditTarget(null);
      return;
    }
    await createSub({
      username: values.username,
      displayName: values.displayName,
      password: values.password,
      initialBalanceMmk: values.initialBalanceMmk || "0",
    }).unwrap();
  }

  async function onAdjustSubmit(input: {
    direction: "credit" | "debit";
    amountMmk: string;
    note?: string;
  }) {
    if (!adjustTarget) return;
    setActionError(null);
    await adjustSub({
      id: adjustTarget.id,
      direction: input.direction,
      amountMmk: input.amountMmk,
      note: input.note,
    }).unwrap();
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-[family-name:var(--font-cinzel)] text-[1.75rem] font-semibold tracking-[0.14em] text-[#e8c547]">
          SUB-AGENTS
        </h2>
        <div className="mt-2 h-px max-w-[140px] bg-gradient-to-r from-[#d4af37] via-[#d4af37]/70 to-transparent" />
        <p className="mt-2 text-sm text-[#9a9280]">
          Create leaf agents with MMK float · player deposits spend it
          {typeof data?.items?.length === "number"
            ? ` · ${data.items.length} total`
            : ""}
          {isFetching ? " · refreshing…" : ""}
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative min-w-0 flex-1 basis-[220px]">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#d4af37]">
            <SearchIcon />
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search username or name…"
            className="sd-input w-full rounded-lg border border-[#3a3220] bg-[#101010] py-2.5 pl-11 pr-3 text-sm text-[#f5efe0] placeholder:text-[#8a8070]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <FilterChip
            active={statusFilter === "Active"}
            onClick={() =>
              setStatusFilter(statusFilter === "Active" ? "all" : "Active")
            }
            tone="green"
          >
            <span className="size-1.5 rounded-full bg-[#2ecc71]" aria-hidden />
            ACTIVE
          </FilterChip>
          <FilterChip
            active={statusFilter === "Blocked"}
            onClick={() =>
              setStatusFilter(statusFilter === "Blocked" ? "all" : "Blocked")
            }
            tone="red"
          >
            <span className="size-1.5 rounded-full bg-[#e74c3c]" aria-hidden />
            BLOCKED
          </FilterChip>

          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4af37]/45 bg-[#121212] px-3 py-2 text-[0.72rem] font-semibold tracking-[0.12em] text-[#e8c547] transition hover:border-[#d4af37]/75"
          >
            <PlusIcon />
            CREATE
          </button>
        </div>
      </div>

      {actionError ? (
        <p className="rounded-lg border border-[#e74c3c]/40 bg-[rgba(120,30,30,0.25)] px-3 py-2 text-sm text-[#ff8f8f]">
          {actionError}
        </p>
      ) : null}

      {isError && !data ? (
        <div className="rounded-xl border border-[#e74c3c]/40 bg-[rgba(120,30,30,0.2)] px-4 py-6 text-center">
          <p className="text-sm text-[#ff8f8f]">
            {extractApiError(error, "Could not load sub-agents.")}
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
        <div className={isFetching ? "opacity-80 transition-opacity" : ""}>
          <DataTable
            columns={columns}
            rows={page.rows}
            rowKey={(row) => row.id}
            loading={isLoading && !data}
            loadingText="Loading sub-agents…"
            emptyText="No sub-agents match your filters."
            minWidthClass="min-w-[640px]"
            page={page.page}
            limit={page.limit}
            total={page.total}
            onPageChange={page.setPage}
            onLimitChange={page.setLimit}
          />
        </div>
      )}

      {formOpen ? (
        <SubAgentFormModal
          busy={creating}
          availableBalanceMmk={availableBalanceMmk}
          onClose={() => setFormOpen(false)}
          onSubmit={onFormSubmit}
        />
      ) : null}

      {editTarget ? (
        <SubAgentFormModal
          busy={updating}
          availableBalanceMmk={availableBalanceMmk}
          initial={{
            username: editTarget.username,
            displayName: editTarget.displayName,
            isActive: editTarget.isActive,
          }}
          onClose={() => setEditTarget(null)}
          onSubmit={onFormSubmit}
        />
      ) : null}

      {adjustTarget ? (
        <AdjustSubBalanceModal
          busy={adjusting}
          availableBalanceMmk={availableBalanceMmk}
          sub={{
            id: adjustTarget.id,
            username: adjustTarget.username,
            balanceMmk: adjustTarget.balanceMmk,
          }}
          onClose={() => setAdjustTarget(null)}
          onSubmit={onAdjustSubmit}
        />
      ) : null}
    </div>
  );
}

function formatMmk(value: string) {
  const n = Number(value);
  if (!Number.isFinite(n)) return value;
  return n.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function formatCreated(iso?: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function FilterChip({
  children,
  active,
  onClick,
  tone,
}: {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
  tone: "green" | "red";
}) {
  const activeClass =
    tone === "green"
      ? "border-[#2ecc71]/55 bg-[rgba(22,90,50,0.35)] text-[#7dffa3]"
      : "border-[#e74c3c]/55 bg-[rgba(120,30,30,0.35)] text-[#ff8f8f]";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-[0.68rem] font-semibold tracking-[0.12em] transition ${
        active
          ? activeClass
          : "border-[#3a3220] bg-[#121212] text-[#c5bba3] hover:border-[#d4af37]/40"
      }`}
    >
      {children}
    </button>
  );
}

function SearchIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden
    >
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16.5 16.5 4 4" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden
    >
      <path d="M16.5 4.5 19.5 7.5 9 18l-4.2 1.2L6 15 16.5 4.5Z" />
      <path d="m14.5 6.5 3 3" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      aria-hidden
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
