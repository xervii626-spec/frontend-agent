"use client";

import { FormEvent, useState } from "react";
import { useAppSelector } from "@/store/hooks";
import {
  useCreateSubAgentMutation,
  useGetSubAgentsQuery,
} from "@/store/api/agentApi";

export default function SubAgentsPage() {
  const role = useAppSelector((s) => s.auth.agent?.role);
  const { data, isLoading, isFetching } = useGetSubAgentsQuery(undefined, {
    skip: role !== "master_agent",
  });
  const [createSub, { isLoading }] = useCreateSubAgentMutation();

  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (role !== "master_agent") {
    return (
      <p className="text-sm text-[#ff8f8f]">
        Only Master Agents can manage Sub-Agents.
      </p>
    );
  }

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await createSub({
        username: username.trim(),
        displayName: displayName.trim(),
        password,
      }).unwrap();
      setUsername("");
      setDisplayName("");
      setPassword("");
    } catch (err) {
      const data =
        err && typeof err === "object" && "data" in err
          ? (err as { data?: { message?: string } }).data
          : null;
      setError(data?.message || "Could not create sub-agent");
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-[family-name:var(--font-cinzel)] text-[1.5rem] font-semibold tracking-[0.14em] text-[#e8c547]">
          SUB-AGENTS
        </h2>
        <p className="mt-1 text-sm text-[#9a9280]">
          Create leaf agents (players only — no further agents)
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
          placeholder="Display name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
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
          disabled={isLoading}
          className="rounded-md bg-[linear-gradient(180deg,#e0c56a_0%,#d4af37_55%,#b8922a_100%)] px-3 py-2 text-sm font-extrabold text-[#1a1205] disabled:opacity-50"
        >
          {isLoading ? "…" : "CREATE SUB"}
        </button>
      </form>

      {error ? <p className="text-sm text-[#ff8f8f]">{error}</p> : null}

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
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[linear-gradient(180deg,#e0c56a_0%,#d4af37_55%,#b8922a_100%)] text-[#1a1204]">
                <th className="px-4 py-3 text-[0.68rem] font-extrabold">USER</th>
                <th className="px-4 py-3 text-[0.68rem] font-extrabold">NAME</th>
                <th className="px-4 py-3 text-[0.68rem] font-extrabold">
                  PLAYERS
                </th>
                <th className="px-4 py-3 text-[0.68rem] font-extrabold">
                  STATUS
                </th>
              </tr>
            </thead>
            <tbody>
              {(data?.items ?? []).map((s) => (
                <tr key={s.id} className="border-t border-[#2a2418]">
                  <td className="px-4 py-3 text-sm text-[#f5efe0]">
                    {s.username}
                  </td>
                  <td className="px-4 py-3 text-sm text-[#c5bba3]">
                    {s.displayName}
                  </td>
                  <td className="px-4 py-3 text-sm tabular-nums">
                    {s.playerCount}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {s.isActive ? (
                      <span className="text-[#7dffa3]">Active</span>
                    ) : (
                      <span className="text-[#ff8f8f]">Blocked</span>
                    )}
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
