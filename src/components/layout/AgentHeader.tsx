"use client";

import { useAppSelector } from "@/store/hooks";

export function AgentHeader() {
  const agent = useAppSelector((s) => s.auth.agent);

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
          <p className="truncate text-[0.72rem] tracking-[0.1em] text-[#c4b48a]">
            {(agent.displayName || agent.username).toUpperCase()}
          </p>
        ) : null}
      </div>
    </header>
  );
}
