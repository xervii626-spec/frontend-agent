"use client";

import { useMemo, useState } from "react";
import {
  DataTable,
  type DataColumn,
} from "@/components/table/DataTable";
import {
  useApprovePlayerPaymentMutation,
  useGetPlayerPaymentsQuery,
  useRejectPlayerPaymentMutation,
  type PlayerPaymentRequest,
} from "@/store/api/agentApi";
import { useAppSelector } from "@/store/hooks";
import { extractApiError } from "@/lib/extractApiError";

type StatusTab = "pending" | "approved" | "rejected" | "all";

export default function PlayerPaymentsPage() {
  const role = useAppSelector((s) => s.auth.agent?.role);
  const isMaster = role === "master_agent";
  const [statusTab, setStatusTab] = useState<StatusTab>("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [actionId, setActionId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const { data, isLoading, isFetching, isError, error: loadError, refetch } =
    useGetPlayerPaymentsQuery({
      status: statusTab === "all" ? undefined : statusTab,
      page,
      limit,
    });
  const [approve] = useApprovePlayerPaymentMutation();
  const [reject] = useRejectPlayerPaymentMutation();

  const items = data?.items ?? [];
  const total = data?.total ?? 0;

  async function onApprove(id: number) {
    setError(null);
    setMsg(null);
    setActionId(id);
    try {
      await approve({ id }).unwrap();
      setMsg("Payment approved.");
    } catch (err) {
      setError(extractApiError(err, "Approve failed."));
    } finally {
      setActionId(null);
    }
  }

  async function onReject(id: number) {
    setError(null);
    setMsg(null);
    setActionId(id);
    try {
      await reject({ id }).unwrap();
      setMsg("Payment rejected.");
    } catch (err) {
      setError(extractApiError(err, "Reject failed."));
    } finally {
      setActionId(null);
    }
  }

  const columns = useMemo<DataColumn<PlayerPaymentRequest>[]>(() => {
    const cols: DataColumn<PlayerPaymentRequest>[] = [
      {
        key: "player",
        header: "PLAYER",
        render: (row) => (
          <span className="text-[#f5efe0]">
            {row.player?.username ?? "—"}
          </span>
        ),
      },
    ];
    if (isMaster) {
      cols.push({
        key: "agent",
        header: "AGENT",
        render: (row) => (
          <span className="text-[#c5bba3]">
            {row.agent?.displayName || row.agent?.username || "—"}
          </span>
        ),
      });
    }
    cols.push(
      {
        key: "type",
        header: "TYPE",
        render: (row) => (
          <span className="uppercase tracking-wide text-[#e8c547]">
            {row.type}
          </span>
        ),
      },
      {
        key: "method",
        header: "METHOD",
        render: (row) => (
          <span className="text-[#c5bba3]">
            {row.method ?? "—"}
            {row.methodPhone ? (
              <span className="mt-0.5 block text-[0.68rem] tabular-nums text-[#8a8070]">
                {row.methodPhone}
              </span>
            ) : null}
          </span>
        ),
      },
      {
        key: "details",
        header: "DETAILS",
        render: (row) => (
          <span className="text-[#c5bba3]">
            {row.type === "withdraw" ? (
              <>
                <span>{row.playerNote || "—"}</span>
                {row.reference ? (
                  <span className="mt-0.5 block text-[0.68rem] tabular-nums text-[#8a8070]">
                    {row.reference}
                  </span>
                ) : null}
              </>
            ) : (
              row.reference || "—"
            )}
          </span>
        ),
      },
      {
        key: "amountMmk",
        header: "MMK",
        render: (row) => (
          <span className={`tabular-nums font-semibold ${amountMmkColorClass(row.amountMmk)}`}>
            {fmt(row.amountMmk)}
          </span>
        ),
      },
      {
        key: "status",
        header: "STATUS",
        render: (row) => <StatusBadge status={row.status} />,
      },
      {
        key: "actions",
        header: "ACTION",
        align: "center",
        render: (row) =>
          row.status === "pending" ? (
            <div className="flex justify-center gap-2">
              <button
                type="button"
                disabled={actionId === row.id}
                onClick={() => onApprove(row.id)}
                className="rounded border border-[#2ecc71]/40 px-2 py-1 text-[0.65rem] text-[#7dffa3] disabled:opacity-50"
              >
                APPROVE
              </button>
              <button
                type="button"
                disabled={actionId === row.id}
                onClick={() => onReject(row.id)}
                className="rounded border border-[#e74c3c]/40 px-2 py-1 text-[0.65rem] text-[#ff8f8f] disabled:opacity-50"
              >
                REJECT
              </button>
            </div>
          ) : (
            <span className="text-[0.65rem] text-[#8a8070]">—</span>
          ),
      },
    );
    return cols;
  }, [actionId, isMaster]);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-[family-name:var(--font-cinzel)] text-[1.5rem] font-semibold tracking-[0.14em] text-[#e8c547]">
          PAYMENTS
        </h2>
        <div className="mt-2 h-px max-w-[140px] bg-gradient-to-r from-[#d4af37] via-[#d4af37]/70 to-transparent" />
        <p className="mt-2 text-sm text-[#9a9280]">
          {isMaster
            ? "Player deposit & withdraw · your downline (incl. sub-agents)"
            : "Player deposit & withdraw · your players"}
          {typeof data?.total === "number" ? ` · ${data.total} total` : ""}
          {isFetching ? " · refreshing…" : ""}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["all", "ALL"],
            ["pending", "PENDING"],
            ["approved", "APPROVED"],
            ["rejected", "REJECTED"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setStatusTab(id);
              setPage(1);
            }}
            className={`rounded-lg px-3 py-2 text-[0.7rem] font-semibold tracking-[0.12em] ${
              statusTab === id
                ? "bg-[#d4af37] text-[#1a1205]"
                : "border border-[#2a2418] text-[#c4b48a] hover:text-[#e8c547]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error ? (
        <p className="rounded-lg border border-[#e74c3c]/40 bg-[rgba(120,30,30,0.25)] px-3 py-2 text-sm text-[#ff8f8f]">
          {error}
        </p>
      ) : null}
      {msg ? <p className="text-sm text-[#7dffa3]">{msg}</p> : null}

      {isError && items.length === 0 ? (
        <div className="rounded-xl border border-[#e74c3c]/40 bg-[rgba(120,30,30,0.2)] px-4 py-6 text-center">
          <p className="text-sm text-[#ff8f8f]">
            {extractApiError(loadError, "Could not load payments.")}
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
            rows={items}
            rowKey={(row) => row.id}
            loading={isLoading && !data}
            loadingText="Loading payments…"
            emptyText="No player payment requests."
            minWidthClass="min-w-[860px]"
            page={page}
            limit={limit}
            total={total}
            onPageChange={setPage}
            onLimitChange={(next) => {
              setLimit(next);
              setPage(1);
            }}
          />
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "approved") {
    return <span className="text-[#7dffa3]">Approved</span>;
  }
  if (status === "rejected") {
    return <span className="text-[#ff8f8f]">Rejected</span>;
  }
  if (status === "cancelled") {
    return <span className="text-[#8a8070]">Cancelled</span>;
  }
  return <span className="text-[#e8c547]">Pending</span>;
}

function amountMmkColorClass(amount: string | number): string {
  const n = Number(amount);
  if (!Number.isFinite(n) || n < 50_000) return "text-[#7dffa3]";
  if (n < 100_000) return "text-[#e8c547]";
  if (n < 500_000) return "text-[#ff9f43]";
  return "text-[#ff6b5a]";
}

function fmt(n: string) {
  const v = Number(n);
  if (!Number.isFinite(v)) return n;
  return v.toLocaleString("en-US", { maximumFractionDigits: 2 });
}
