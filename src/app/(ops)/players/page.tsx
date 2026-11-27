"use client";

import { FormEvent, useState } from "react";
import {
  useAdjustBalanceMutation,
  useCreatePlayerMutation,
  useGetPlayersQuery,
  useGetSummaryQuery,
} from "@/store/api/agentApi";

export default function AgentPlayersPage() {
  const { data, isLoading, isFetching, refetch } = useGetPlayersQuery();
  const { data: summary } = useGetSummaryQuery();
  const [createPlayer, { isLoading: creating }] = useCreatePlayerMutation();
  const [adjust, { isLoading: adjusting }] = useAdjustBalanceMutation();
  const mmkPerUsd = Number(summary?.mmkPerUsd || 4500);

  const [username, setUsername] = useState("");
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMsg(null);
    try {
      await createPlayer({
        username: username.trim(),
        nickname: nickname.trim(),
        password,
      }).unwrap();
      setUsername("");
      setNickname("");
      setPassword("");
      setMsg("Player created.");
    } catch (err) {
      setError(extractError(err));
    }
  }

  async function onAdjust(id: number, direction: "credit" | "debit") {
    const amountMmk = window.prompt(`MMK amount to ${direction}?`);
    if (!amountMmk || !/^\d+(\.\d{1,2})?$/.test(amountMmk)) return;
    const mmk = Number(amountMmk);
    if (!Number.isFinite(mmk) || mmk <= 0 || !mmkPerUsd) return;
    // Wallet API still stores USD; convert MMK → USD for the request
    const amount = (mmk / mmkPerUsd).toFixed(4);
    setError(null);
    try {
      await adjust({ id, direction, amount }).unwrap();
      setMsg(`Balance ${direction} ok.`);
      refetch();
    } catch (err) {
      setError(extractError(err));
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-[family-name:var(--font-cinzel)] text-[1.5rem] font-semibold tracking-[0.14em] text-[#e8c547]">
          PLAYERS
        </h2>
        <p className="mt-1 text-sm text-[#9a9280]">
          Create & adjust downline players
          {typeof data?.total === "number" ? ` · ${data.total} total` : ""}
          {isFetching ? " · refreshing…" : ""}
        </p>
      </div>

      <form
        onSubmit={onCreate}
        className="grid gap-3 rounded-xl border border-[#d4af37]/35 bg-[#0c0c0c] p-4 sm:grid-cols-4"
      >
        <input
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="rounded-md border border-[#3a3220] bg-[#101010] px-3 py-2 text-sm"
        />
        <input
          placeholder="Nickname"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          className="rounded-md border border-[#3a3220] bg-[#101010] px-3 py-2 text-sm"
        />
        <input
          placeholder="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded-md border border-[#3a3220] bg-[#101010] px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={creating}
          className="rounded-md bg-[linear-gradient(180deg,#e0c56a_0%,#d4af37_55%,#b8922a_100%)] px-3 py-2 text-sm font-extrabold text-[#1a1205] disabled:opacity-50"
        >
          {creating ? "…" : "CREATE"}
        </button>
      </form>

      {error ? (
        <p className="text-sm text-[#ff8f8f]">{error}</p>
      ) : null}
      {msg ? <p className="text-sm text-[#7dffa3]">{msg}</p> : null}

      {isLoading && !data ? (
        <div className="flex min-h-[30vh] flex-col items-center justify-center gap-3">
          <span className="size-8 animate-spin rounded-full border-2 border-[#d4af37]/25 border-t-[#d4af37]" />
          <p className="text-sm tracking-[0.16em] text-[#d4af37]">Loading…</p>
        </div>
      ) : (
        <div
          className={`overflow-hidden rounded-xl border border-[#d4af37]/35 bg-[#0c0c0c] transition-opacity ${
            isFetching ? "opacity-80" : "opacity-100"
          }`}
        >
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="bg-[linear-gradient(180deg,#e0c56a_0%,#d4af37_55%,#b8922a_100%)] text-[#1a1204]">
                <th className="px-4 py-3 text-[0.68rem] font-extrabold">USER</th>
                <th className="px-4 py-3 text-[0.68rem] font-extrabold">NICK</th>
                <th className="px-4 py-3 text-[0.68rem] font-extrabold">
                  BALANCE
                </th>
                <th className="px-4 py-3 text-center text-[0.68rem] font-extrabold">
                  ACTIONS
                </th>
              </tr>
            </thead>
            <tbody>
              {(data?.items ?? []).map((p) => (
                <tr key={p.id} className="border-t border-[#2a2418]">
                  <td className="px-4 py-3 text-sm text-[#f5efe0]">
                    {p.username}
                    <span className="ml-2 text-[0.65rem] text-[#8a8070]">
                      #{p.id}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-[#c5bba3]">
                    {p.nickname}
                  </td>
                  <td className="px-4 py-3 text-sm tabular-nums text-[#e8c547]">
                    {(
                      Number(p.wallet?.realBalance ?? 0) * mmkPerUsd
                    ).toLocaleString("en-US", {
                      maximumFractionDigits: 0,
                    })}{" "}
                    MMK
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-center gap-2">
                      <button
                        type="button"
                        disabled={adjusting}
                        onClick={() => onAdjust(p.id, "credit")}
                        className="rounded border border-[#2ecc71]/40 px-2 py-1 text-[0.65rem] text-[#7dffa3]"
                      >
                        CREDIT
                      </button>
                      <button
                        type="button"
                        disabled={adjusting}
                        onClick={() => onAdjust(p.id, "debit")}
                        className="rounded border border-[#e74c3c]/40 px-2 py-1 text-[0.65rem] text-[#ff8f8f]"
                      >
                        DEBIT
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function extractError(err: unknown): string {
  if (err && typeof err === "object" && "data" in err) {
    const data = (err as { data?: { message?: unknown } }).data;
    const message = data?.message;
    if (Array.isArray(message)) return message.join(", ");
    if (typeof message === "string") return message;
  }
  return "Request failed";
}
