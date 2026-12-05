"use client";

import { FormEvent, useMemo, useState } from "react";
import {
  DataTable,
  type DataColumn,
} from "@/components/table/DataTable";
import { useAppSelector } from "@/store/hooks";
import {
  useApproveBalanceRequestMutation,
  useCreateBalanceRequestMutation,
  useCreateMasterBalanceRequestMutation,
  useGetBalanceRequestsQuery,
  useGetMasterBalanceRequestsQuery,
  useRejectBalanceRequestMutation,
} from "@/store/api/agentApi";
import { useAgentMeQuery } from "@/store/api/authApi";
import { extractApiError } from "@/lib/extractApiError";

type SubReqRow = {
  id: number;
  subAgentId: number;
  amountMmk: string;
  status: string;
  note: string | null;
  reviewerNote: string | null;
  createdAt: string;
  subAgent: {
    id: number;
    username: string | null;
    displayName: string | null;
    balanceMmk: string | null;
  } | null;
};

type MasterReqRow = {
  id: number;
  masterId: number;
  amountMmk: string;
  status: string;
  note: string | null;
  reviewerNote: string | null;
  createdAt: string;
};

export default function BalancePage() {
  const agent = useAppSelector((s) => s.auth.agent);
  const isMaster = agent?.role === "master_agent";
  const isSub = agent?.role === "sub_agent";
  const { data: me, isFetching: meFetching } = useAgentMeQuery(undefined, {
    // Keep float fresh after deposit/withdraw approve (SSE also invalidates).
    pollingInterval: 15_000,
    refetchOnFocus: true,
    refetchOnMountOrArgChange: true,
  });
  const myBalance =
    me?.balanceMmk ?? agent?.balanceMmk ?? "0.00";

  const [status, setStatus] = useState<"all" | "pending" | "approved" | "rejected">(
    "pending",
  );
  const [page, setPage] = useState(1);
  const [amountMmk, setAmountMmk] = useState("");
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const subReqs = useGetBalanceRequestsQuery(
    {
      status: status === "all" ? undefined : status,
      page,
      limit: 20,
    },
    { skip: !isMaster && !isSub },
  );

  const masterReqs = useGetMasterBalanceRequestsQuery(
    {
      status: status === "all" ? undefined : status,
      page,
      limit: 20,
    },
    { skip: !isMaster },
  );

  const [createSubReq, { isLoading: creatingSub }] =
    useCreateBalanceRequestMutation();
  const [createMasterReq, { isLoading: creatingMaster }] =
    useCreateMasterBalanceRequestMutation();
  const [approveReq, { isLoading: approving }] =
    useApproveBalanceRequestMutation();
  const [rejectReq, { isLoading: rejecting }] =
    useRejectBalanceRequestMutation();
  const busyId = approving || rejecting;
  const creating = creatingSub || creatingMaster;

  const subColumns = useMemo<DataColumn<SubReqRow>[]>(() => {
    const cols: DataColumn<SubReqRow>[] = [];
    if (isMaster) {
      cols.push({
        key: "sub",
        header: "SUB-AGENT",
        render: (row) => (
          <div>
            <p className="text-sm font-semibold text-[#f5efe0]">
              {row.subAgent?.username ?? `Sub #${row.subAgentId}`}
            </p>
            <p className="text-[0.7rem] text-[#9a9280]">
              Float now: {formatMmk(row.subAgent?.balanceMmk)} MMK
            </p>
          </div>
        ),
      });
    }
    cols.push(
      {
        key: "amount",
        header: "AMOUNT",
        render: (row) => (
          <span className="text-sm font-semibold tabular-nums text-[#e8c547]">
            {formatMmk(row.amountMmk)} MMK
          </span>
        ),
      },
      {
        key: "note",
        header: "NOTE",
        render: (row) => (
          <span className="text-sm text-[#c5bba3]">{row.note || "—"}</span>
        ),
      },
      {
        key: "created",
        header: "CREATED",
        render: (row) => (
          <span className="text-sm tabular-nums text-[#c5bba3]">
            {formatWhen(row.createdAt)}
          </span>
        ),
      },
      {
        key: "status",
        header: "STATUS",
        render: (row) => <StatusPill status={row.status} />,
      },
    );
    if (isMaster) {
      cols.push({
        key: "actions",
        header: "ACTIONS",
        align: "center",
        render: (row) =>
          row.status === "pending" ? (
            <div className="flex flex-wrap justify-center gap-1.5">
              <button
                type="button"
                disabled={busyId}
                onClick={async () => {
                  setActionError(null);
                  try {
                    await approveReq({ id: row.id }).unwrap();
                  } catch (e) {
                    setActionError(
                      extractApiError(e, "Could not approve request."),
                    );
                  }
                }}
                className="h-8 rounded-md border border-[#2ecc71]/45 px-2.5 text-[0.72rem] font-bold text-[#7dffa3] hover:bg-[rgba(22,90,50,0.3)] disabled:opacity-50"
              >
                Approve
              </button>
              <button
                type="button"
                disabled={busyId}
                onClick={async () => {
                  setActionError(null);
                  try {
                    await rejectReq({ id: row.id }).unwrap();
                  } catch (e) {
                    setActionError(
                      extractApiError(e, "Could not reject request."),
                    );
                  }
                }}
                className="h-8 rounded-md border border-[#e74c3c]/45 px-2.5 text-[0.72rem] font-bold text-[#ff8f8f] hover:bg-[rgba(120,30,30,0.3)] disabled:opacity-50"
              >
                Reject
              </button>
            </div>
          ) : (
            <span className="text-xs text-[#8a8070]">—</span>
          ),
      });
    }
    return cols;
  }, [approveReq, busyId, isMaster, rejectReq]);

  const masterReqColumns = useMemo<DataColumn<MasterReqRow>[]>(
    () => [
      {
        key: "amount",
        header: "AMOUNT",
        render: (row) => (
          <span className="text-sm font-semibold tabular-nums text-[#e8c547]">
            {formatMmk(row.amountMmk)} MMK
          </span>
        ),
      },
      {
        key: "note",
        header: "NOTE",
        render: (row) => (
          <span className="text-sm text-[#c5bba3]">{row.note || "—"}</span>
        ),
      },
      {
        key: "created",
        header: "CREATED",
        render: (row) => (
          <span className="text-sm tabular-nums text-[#c5bba3]">
            {formatWhen(row.createdAt)}
          </span>
        ),
      },
      {
        key: "status",
        header: "STATUS",
        render: (row) => <StatusPill status={row.status} />,
      },
    ],
    [],
  );

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!/^\d+(\.\d{1,2})?$/.test(amountMmk.trim()) || Number(amountMmk) <= 0) {
      setFormError("Enter a positive MMK amount.");
      return;
    }
    try {
      const body = {
        amountMmk: Number(amountMmk).toFixed(2),
        note: note.trim() || undefined,
      };
      if (isMaster) await createMasterReq(body).unwrap();
      else await createSubReq(body).unwrap();
      setAmountMmk("");
      setNote("");
      setStatus("pending");
      setPage(1);
    } catch (err) {
      setFormError(extractApiError(err, "Could not create request."));
    }
  }

  const listFetching = isMaster
    ? subReqs.isFetching || masterReqs.isFetching
    : subReqs.isFetching;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-[family-name:var(--font-cinzel)] text-[1.75rem] font-semibold tracking-[0.14em] text-[#e8c547]">
          BALANCE
        </h2>
        <div className="mt-2 h-px max-w-[140px] bg-gradient-to-r from-[#d4af37] via-[#d4af37]/70 to-transparent" />
        <p className="mt-2 text-sm text-[#9a9280]">
          {isMaster
            ? "Your float · fund subs from it · request more from admin"
            : "Your float credit · request more from your master"}
          {listFetching ? " · refreshing…" : ""}
        </p>
      </div>

      {isMaster || isSub ? (
        <div className="rounded-xl border border-[#d4af37]/35 bg-[#101010] p-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[0.7rem] font-semibold tracking-[0.14em] text-[#d4af37]">
                YOUR BALANCE
              </p>
              <p className="mt-1 font-[family-name:var(--font-cinzel)] text-3xl tracking-[0.04em] text-[#e8c547]">
                {formatMmk(myBalance)}{" "}
                <span className="text-base text-[#9a9280]">MMK</span>
              </p>
            </div>
            {meFetching ? (
              <span className="text-[0.7rem] tracking-[0.1em] text-[#8a8070]">
                UPDATING…
              </span>
            ) : null}
          </div>
          <p className="mt-2 text-xs text-[#8a8070]">
            {isMaster
              ? "Player deposit ↓ · withdraw ↑ (any method, amount only). Funding subs also uses this balance."
              : "Player deposit ↓ · withdraw ↑ (any method, amount only). Request more when too low to approve deposits."}
          </p>

          <form onSubmit={onCreate} className="mt-4 grid gap-3 sm:grid-cols-3">
            <label className="block sm:col-span-1">
              <span className="mb-1 block text-[0.7rem] font-semibold tracking-[0.12em] text-[#d4af37]">
                REQUEST AMOUNT (MMK)
              </span>
              <input
                value={amountMmk}
                onChange={(e) =>
                  setAmountMmk(e.target.value.replace(/[^\d.]/g, ""))
                }
                placeholder="e.g. 200000"
                className="w-full rounded-md border border-[#3a3220] bg-[#0c0c0c] px-3 py-2.5 text-sm text-[#f5efe0] placeholder:text-[#6b6560]"
                disabled={creating}
                inputMode="decimal"
              />
            </label>
            <label className="block sm:col-span-1">
              <span className="mb-1 block text-[0.7rem] font-semibold tracking-[0.12em] text-[#d4af37]">
                NOTE (OPTIONAL)
              </span>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-md border border-[#3a3220] bg-[#0c0c0c] px-3 py-2.5 text-sm text-[#f5efe0]"
                disabled={creating}
              />
            </label>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={creating}
                className="w-full rounded-md bg-[linear-gradient(180deg,#e0c56a_0%,#d4af37_55%,#b8922a_100%)] px-3 py-2.5 text-sm font-extrabold tracking-[0.1em] text-[#1a1205] disabled:opacity-60"
              >
                {creating
                  ? "SENDING…"
                  : isMaster
                    ? "REQUEST FROM ADMIN"
                    : "REQUEST BALANCE"}
              </button>
            </div>
          </form>
          {formError ? (
            <p className="mt-2 text-sm text-[#ff8f8f]">{formError}</p>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {(["pending", "approved", "rejected", "all"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setStatus(s);
              setPage(1);
            }}
            className={`rounded-full border px-3 py-1.5 text-[0.72rem] font-semibold tracking-[0.1em] ${
              status === s
                ? "border-[#d4af37]/70 bg-[rgba(120,90,20,0.35)] text-[#e8c547]"
                : "border-[#3a3220] text-[#9a9280] hover:border-[#d4af37]/40"
            }`}
          >
            {s.toUpperCase()}
          </button>
        ))}
      </div>

      {actionError ? (
        <p className="rounded-lg border border-[#e74c3c]/40 bg-[rgba(120,30,30,0.25)] px-3 py-2 text-sm text-[#ff8f8f]">
          {actionError}
        </p>
      ) : null}

      {isMaster ? (
        <>
          <h3 className="font-[family-name:var(--font-cinzel)] text-base tracking-[0.1em] text-[#e8c547]">
            YOUR REQUESTS TO ADMIN
          </h3>
          {masterReqs.isError && !masterReqs.data ? (
            <ErrorBox
              message={extractApiError(
                masterReqs.error,
                "Could not load your admin requests.",
              )}
              onRetry={() => masterReqs.refetch()}
            />
          ) : (
            <DataTable
              columns={masterReqColumns}
              rows={(masterReqs.data?.items ?? []) as MasterReqRow[]}
              rowKey={(row) => `m-${row.id}`}
              loading={masterReqs.isLoading && !masterReqs.data}
              loadingText="Loading requests…"
              emptyText="No requests to admin yet."
              minWidthClass="min-w-[560px]"
              page={page}
              limit={20}
              total={masterReqs.data?.total ?? 0}
              onPageChange={setPage}
              onLimitChange={() => undefined}
            />
          )}

          <h3 className="mt-2 font-[family-name:var(--font-cinzel)] text-base tracking-[0.1em] text-[#e8c547]">
            SUB-AGENT REQUESTS
          </h3>
        </>
      ) : null}

      {subReqs.isError && !subReqs.data ? (
        <ErrorBox
          message={extractApiError(
            subReqs.error,
            "Could not load balance requests.",
          )}
          onRetry={() => subReqs.refetch()}
        />
      ) : (
        <DataTable
          columns={subColumns}
          rows={(subReqs.data?.items ?? []) as SubReqRow[]}
          rowKey={(row) => row.id}
          loading={subReqs.isLoading && !subReqs.data}
          loadingText="Loading requests…"
          emptyText="No balance requests."
          minWidthClass="min-w-[640px]"
          page={page}
          limit={20}
          total={subReqs.data?.total ?? 0}
          onPageChange={setPage}
          onLimitChange={() => undefined}
        />
      )}
    </div>
  );
}

function ErrorBox({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="rounded-xl border border-[#e74c3c]/40 bg-[rgba(120,30,30,0.2)] px-4 py-6 text-center">
      <p className="text-sm text-[#ff8f8f]">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 rounded-md border border-[#d4af37]/50 px-3 py-1.5 text-xs font-semibold text-[#e8c547]"
      >
        Retry
      </button>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending:
      "border-[#d4af37]/45 bg-[rgba(120,90,20,0.35)] text-[#e8c547]",
    approved:
      "border-[#2ecc71]/40 bg-[rgba(22,90,50,0.4)] text-[#7dffa3]",
    rejected:
      "border-[#e74c3c]/45 bg-[rgba(120,30,30,0.4)] text-[#ff8f8f]",
  };
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-[0.68rem] font-semibold capitalize ${
        map[status] ?? "border-[#3a3220] text-[#c5bba3]"
      }`}
    >
      {status}
    </span>
  );
}

function formatMmk(value?: string | null) {
  if (value == null || value === "") return "0";
  const n = Number(value);
  if (!Number.isFinite(n)) return value;
  return n.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function formatWhen(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
