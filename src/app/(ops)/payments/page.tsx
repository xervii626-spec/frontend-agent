"use client";

import { FormEvent, useMemo, useState } from "react";
import { useAppSelector } from "@/store/hooks";
import {
  useApproveAgentPaymentMutation,
  useCancelAgentPaymentMutation,
  useCreateAgentPaymentMutation,
  useGetAgentPaymentsQuery,
  useGetPaymentRateQuery,
  useGetPlayersQuery,
  useRejectAgentPaymentMutation,
} from "@/store/api/agentApi";

type StatusTab = "pending" | "approved" | "rejected" | "all";

export default function AgentPaymentsPage() {
  const role = useAppSelector((s) => s.auth.agent?.role);
  const isMaster = role === "master_agent";
  const isSub = role === "sub_agent";

  const [statusTab, setStatusTab] = useState<StatusTab>("pending");
  const [actionId, setActionId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const { data: rateData } = useGetPaymentRateQuery();
  const { data: playersData } = useGetPlayersQuery(undefined, { skip: !isSub });
  const {
    data: paymentsData,
    isLoading,
    isFetching,
  } = useGetAgentPaymentsQuery({
    status: statusTab === "all" ? undefined : statusTab,
    page: 1,
    limit: 50,
  });

  const [createPayment, { isLoading: creating }] =
    useCreateAgentPaymentMutation();
  const [approvePayment] = useApproveAgentPaymentMutation();
  const [rejectPayment] = useRejectAgentPaymentMutation();
  const [cancelPayment] = useCancelAgentPaymentMutation();

  const [playerId, setPlayerId] = useState("");
  const [type, setType] = useState<"deposit" | "withdraw">("deposit");
  const [amountMmk, setAmountMmk] = useState("");
  const [note, setNote] = useState("");

  const items = paymentsData?.items ?? [];
  const rate = rateData?.mmkPerUsd ?? "—";

  const playerOptions = useMemo(
    () => playersData?.items ?? [],
    [playersData?.items],
  );

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMsg(null);
    const pid = Number(playerId);
    if (!Number.isFinite(pid) || pid < 1) {
      setError("Select a player.");
      return;
    }
    if (!/^\d+(\.\d{1,2})?$/.test(amountMmk) || Number(amountMmk) <= 0) {
      setError("Enter a valid MMK amount.");
      return;
    }
    try {
      await createPayment({
        playerId: pid,
        type,
        amountMmk,
        note: note.trim() || undefined,
      }).unwrap();
      setAmountMmk("");
      setNote("");
      setMsg("Request sent to master.");
    } catch (err) {
      setError(extractError(err));
    }
  }

  async function onApprove(id: number) {
    setError(null);
    setActionId(id);
    try {
      await approvePayment({ id }).unwrap();
      setMsg(`Request #${id} approved.`);
    } catch (err) {
      setError(extractError(err));
    } finally {
      setActionId(null);
    }
  }

  async function onReject(id: number) {
    setError(null);
    setActionId(id);
    try {
      await rejectPayment({ id }).unwrap();
      setMsg(`Request #${id} rejected.`);
    } catch (err) {
      setError(extractError(err));
    } finally {
      setActionId(null);
    }
  }

  async function onCancel(id: number) {
    setError(null);
    setActionId(id);
    try {
      await cancelPayment(id).unwrap();
      setMsg(`Request #${id} cancelled.`);
    } catch (err) {
      setError(extractError(err));
    } finally {
      setActionId(null);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-[family-name:var(--font-cinzel)] text-[1.5rem] font-semibold tracking-[0.14em] text-[#e8c547]">
          PAYMENTS
        </h2>
        <p className="mt-1 text-sm text-[#9a9280]">
          {isMaster
            ? "Approve or reject sub-agent deposit / withdraw requests"
            : "Request deposit / withdraw for your players → master reviews"}
          {" · "}
          rate {rate} MMK/USD
          {isFetching ? " · live…" : ""}
        </p>
      </div>

      {isSub ? (
        <form
          onSubmit={onCreate}
          className="grid gap-3 rounded-xl border border-[#d4af37]/35 bg-[#0c0c0c] p-4 sm:grid-cols-5"
        >
          <select
            value={playerId}
            onChange={(e) => setPlayerId(e.target.value)}
            className="rounded-md border border-[#3a3220] bg-[#101010] px-3 py-2 text-sm"
            required
          >
            <option value="">Player…</option>
            {playerOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.username} #{p.id}
              </option>
            ))}
          </select>
          <select
            value={type}
            onChange={(e) =>
              setType(e.target.value as "deposit" | "withdraw")
            }
            className="rounded-md border border-[#3a3220] bg-[#101010] px-3 py-2 text-sm"
          >
            <option value="deposit">DEPOSIT</option>
            <option value="withdraw">WITHDRAW</option>
          </select>
          <input
            placeholder="Amount MMK"
            value={amountMmk}
            onChange={(e) => setAmountMmk(e.target.value)}
            className="rounded-md border border-[#3a3220] bg-[#101010] px-3 py-2 text-sm"
            required
          />
          <input
            placeholder="Note (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="rounded-md border border-[#3a3220] bg-[#101010] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={creating}
            className="rounded-md bg-[linear-gradient(180deg,#e0c56a_0%,#d4af37_55%,#b8922a_100%)] px-3 py-2 text-sm font-extrabold text-[#1a1205] disabled:opacity-50"
          >
            {creating ? "…" : "REQUEST"}
          </button>
        </form>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["pending", "PENDING"],
            ["approved", "APPROVED"],
            ["rejected", "REJECTED"],
            ["all", "ALL"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setStatusTab(id)}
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

      {error ? <p className="text-sm text-[#ff8f8f]">{error}</p> : null}
      {msg ? <p className="text-sm text-[#7dffa3]">{msg}</p> : null}

      {isLoading && !paymentsData ? (
        <div className="flex min-h-[30vh] flex-col items-center justify-center gap-3">
          <span className="size-8 animate-spin rounded-full border-2 border-[#d4af37]/25 border-t-[#d4af37]" />
          <p className="text-sm tracking-[0.16em] text-[#d4af37]">Loading…</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#d4af37]/35 bg-[#0c0c0c]">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="bg-[linear-gradient(180deg,#e0c56a_0%,#d4af37_55%,#b8922a_100%)] text-[#1a1204]">
                <th className="px-4 py-3 text-[0.68rem] font-extrabold">ID</th>
                <th className="px-4 py-3 text-[0.68rem] font-extrabold">
                  PLAYER
                </th>
                {isMaster ? (
                  <th className="px-4 py-3 text-[0.68rem] font-extrabold">
                    SUB
                  </th>
                ) : null}
                <th className="px-4 py-3 text-[0.68rem] font-extrabold">TYPE</th>
                <th className="px-4 py-3 text-[0.68rem] font-extrabold">MMK</th>
                <th className="px-4 py-3 text-[0.68rem] font-extrabold">
                  STATUS
                </th>
                <th className="px-4 py-3 text-center text-[0.68rem] font-extrabold">
                  ACTION
                </th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td
                    colSpan={isMaster ? 7 : 6}
                    className="px-4 py-10 text-center text-sm text-[#8a8070]"
                  >
                    No payment requests.
                  </td>
                </tr>
              ) : (
                items.map((row) => (
                  <tr key={row.id} className="border-t border-[#2a2418]">
                    <td className="px-4 py-3 text-sm tabular-nums text-[#c5bba3]">
                      #{row.id}
                    </td>
                    <td className="px-4 py-3 text-sm text-[#f5efe0]">
                      {row.player?.username ?? row.playerId}
                    </td>
                    {isMaster ? (
                      <td className="px-4 py-3 text-sm text-[#c5bba3]">
                        {row.requester?.username ?? row.requesterId}
                      </td>
                    ) : null}
                    <td className="px-4 py-3 text-sm uppercase tracking-wide text-[#e8c547]">
                      {row.type}
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-[#f5efe0]">
                      {fmt(row.amountMmk)}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-center gap-2">
                        {isMaster && row.status === "pending" ? (
                          <>
                            <button
                              type="button"
                              disabled={actionId === row.id}
                              onClick={() => onApprove(row.id)}
                              className="rounded border border-[#2ecc71]/40 px-2 py-1 text-[0.65rem] text-[#7dffa3]"
                            >
                              APPROVE
                            </button>
                            <button
                              type="button"
                              disabled={actionId === row.id}
                              onClick={() => onReject(row.id)}
                              className="rounded border border-[#e74c3c]/40 px-2 py-1 text-[0.65rem] text-[#ff8f8f]"
                            >
                              REJECT
                            </button>
                          </>
                        ) : null}
                        {isSub && row.status === "pending" ? (
                          <button
                            type="button"
                            disabled={actionId === row.id}
                            onClick={() => onCancel(row.id)}
                            className="rounded border border-[#e74c3c]/40 px-2 py-1 text-[0.65rem] text-[#ff8f8f]"
                          >
                            CANCEL
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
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

function fmt(n: string) {
  const v = Number(n);
  if (!Number.isFinite(v)) return n;
  return v.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function extractError(err: unknown): string {
  if (err && typeof err === "object" && "data" in err) {
    const data = (err as { data?: { message?: unknown } }).data;
    const message = data?.message;
    if (Array.isArray(message)) return message.join(", ");
    if (typeof message === "string") return message;
    if (message && typeof message === "object" && "message" in message) {
      const nested = (message as { message?: unknown }).message;
      if (typeof nested === "string") return nested;
    }
  }
  return "Request failed";
}
