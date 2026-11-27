"use client";

import {
  useGetActivityQuery,
  useGetAgentBigWinsQuery,
  useGetSummaryQuery,
} from "@/store/api/agentApi";

export default function AgentDashboardPage() {
  const { data: summary, isLoading: sumLoading, isFetching: sumRefreshing } =
    useGetSummaryQuery();
  const {
    data: activity,
    isLoading: actLoading,
    isFetching: actRefreshing,
  } = useGetActivityQuery({
    page: 1,
    limit: 30,
  });
  const { data: bigWins } = useGetAgentBigWinsQuery(undefined, {
    pollingInterval: 20_000,
  });

  if (sumLoading && actLoading) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3">
        <span className="size-8 animate-spin rounded-full border-2 border-[#d4af37]/25 border-t-[#d4af37]" />
        <p className="text-sm tracking-[0.16em] text-[#d4af37]">Loading…</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {(bigWins?.items?.length ?? 0) > 0 ? (
        <div className="rounded-xl border border-[#d4af37]/45 bg-[#0c140f] px-4 py-3">
          <p className="text-[0.65rem] font-semibold tracking-[0.16em] text-[#d4af37]">
            BIG WINS · DOWNLINE
          </p>
          <ul className="mt-2 space-y-1.5">
            {bigWins!.items.slice(0, 5).map((w) => (
              <li
                key={w.id}
                className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#f5efe0]"
              >
                <span>
                  {w.username}{" "}
                  <span className="text-[#8a8070]">#{w.playerId}</span>
                </span>
                <span className="font-semibold tabular-nums text-[#e8c547]">
                  {fmt(w.amountMmk)} MMK
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div>
        <h2 className="font-[family-name:var(--font-cinzel)] text-[1.5rem] font-semibold tracking-[0.14em] text-[#e8c547]">
          WIN / LOSE
        </h2>
        <p className="mt-1 text-sm text-[#9a9280]">
          Your downline players only
          {sumRefreshing || actRefreshing ? " · refreshing…" : ""}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="PLAYERS" value={String(summary?.playerCount ?? "—")} />
        <Stat
          label="TOTAL BET (LOSE SIDE)"
          value={summary ? `${fmt(summary.totalBetMmk)} MMK` : "—"}
        />
        <Stat
          label="TOTAL WIN"
          value={summary ? `${fmt(summary.totalWinMmk)} MMK` : "—"}
        />
        <Stat
          label="NET (WIN − BET)"
          value={summary ? `${fmt(summary.netMmk)} MMK` : "—"}
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-[#d4af37]/35 bg-[#0c0c0c]">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <thead>
            <tr className="bg-[linear-gradient(180deg,#e0c56a_0%,#d4af37_55%,#b8922a_100%)] text-[#1a1204]">
              <th className="px-4 py-3 text-[0.68rem] font-extrabold tracking-[0.14em]">
                TIME
              </th>
              <th className="px-4 py-3 text-[0.68rem] font-extrabold tracking-[0.14em]">
                PLAYER
              </th>
              <th className="px-4 py-3 text-[0.68rem] font-extrabold tracking-[0.14em]">
                KIND
              </th>
              <th className="px-4 py-3 text-[0.68rem] font-extrabold tracking-[0.14em]">
                AMOUNT MMK
              </th>
            </tr>
          </thead>
          <tbody>
            {(activity?.items ?? []).length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-10 text-center text-sm text-[#8a8070]"
                >
                  No win/lose activity yet.
                </td>
              </tr>
            ) : (
              activity!.items.map((row) => (
                <tr key={row.id} className="border-t border-[#2a2418]">
                  <td className="px-4 py-3 text-sm text-[#c5bba3]">
                    {new Date(row.createdAt).toLocaleString("en-GB")}
                  </td>
                  <td className="px-4 py-3 text-sm text-[#f5efe0]">
                    {row.username}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[0.68rem] font-semibold ${
                        row.kind === "Win"
                          ? "border-[#2ecc71]/40 text-[#7dffa3]"
                          : "border-[#e74c3c]/40 text-[#ff8f8f]"
                      }`}
                    >
                      {row.kind}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm tabular-nums text-[#f5efe0]">
                    {fmt(row.amountMmk)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[#2f291c] bg-[#101010] px-4 py-3">
      <p className="text-[0.58rem] font-semibold tracking-[0.14em] text-[#8a8070]">
        {label}
      </p>
      <p className="mt-2 text-lg font-semibold tabular-nums text-[#e8c547]">
        {value}
      </p>
    </div>
  );
}

function fmt(n: string | number) {
  const v = Number(n);
  if (!Number.isFinite(v)) return String(n);
  return v.toLocaleString("en-US", { maximumFractionDigits: 2 });
}
