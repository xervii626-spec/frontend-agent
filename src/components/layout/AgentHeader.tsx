"use client";

import { useAppSelector } from "@/store/hooks";
import { useAgentMeQuery } from "@/store/api/authApi";

export function AgentHeader() {
  const agent = useAppSelector((s) => s.auth.agent);
  const { data: me } = useAgentMeQuery(undefined, {
    skip: !agent,
    pollingInterval: 20_000,
    refetchOnFocus: true,
  });
  const balance = me?.balanceMmk ?? agent?.balanceMmk;
  const showBalance =
    agent?.role === "master_agent" || agent?.role === "sub_agent";

  return (
    <header className="sticky top-0 z-20 border-b border-[#2a2418] bg-[#070707] px-6 py-4 md:px-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-cinzel)] text-lg tracking-[0.1em] text-[#e8c547]">
            AGENT CONTROL
          </h1>
          <p className="mt-0.5 text-[0.7rem] tracking-[0.14em] text-[#8a8070]">
            Win / Lose downline view
          </p>
        </div>
        {agent?.username ? (
          <div className="text-right">
            <p className="truncate text-[0.72rem] tracking-[0.1em] text-[#c4b48a]">
              {(agent.displayName || agent.username).toUpperCase()}
            </p>
            {showBalance ? (
              <p className="mt-0.5 text-[0.75rem] font-semibold tabular-nums tracking-[0.06em] text-[#e8c547]">
                {formatMmk(balance)} MMK
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </header>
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
