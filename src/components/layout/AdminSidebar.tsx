"use client";

import { usePathname } from "next/navigation";
import { SdLogo } from "@/components/brand/SdLogo";
import { useNavTransition } from "@/components/layout/NavTransition";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { agentApi } from "@/store/api/agentApi";

export function AdminSidebar() {
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const agent = useAppSelector((s) => s.auth.agent);
  const isMaster = agent?.role === "master_agent";
  const { navigate, pendingHref, prefetch } = useNavTransition();

  const nav = [
    { href: "/dashboard", label: "DASHBOARD" },
    { href: "/leaderboard", label: "LEADERBOARD" },
    { href: "/players", label: "PLAYERS" },
    { href: "/payments", label: "PAYMENTS" },
    ...(isMaster ? [{ href: "/sub-agents", label: "SUB-AGENTS" }] : []),
  ];

  function warmRoute(href: string) {
    prefetch(href);
    if (href === "/dashboard") {
      dispatch(agentApi.util.prefetch("getSummary", undefined, { force: false }));
      dispatch(
        agentApi.util.prefetch(
          "getActivity",
          { page: 1, limit: 30 },
          { force: false },
        ),
      );
      dispatch(
        agentApi.util.prefetch("getAgentBigWins", undefined, { force: false }),
      );
    } else if (href === "/leaderboard") {
      dispatch(
        agentApi.util.prefetch(
          "getAgentLeaderboard",
          { metric: "win", period: "day", limit: 50 },
          { force: false },
        ),
      );
    } else if (href === "/players") {
      dispatch(agentApi.util.prefetch("getPlayers", undefined, { force: false }));
      dispatch(agentApi.util.prefetch("getSummary", undefined, { force: false }));
    } else if (href === "/payments") {
      dispatch(
        agentApi.util.prefetch(
          "getAgentPayments",
          { status: "pending", page: 1, limit: 50 },
          { force: false },
        ),
      );
      dispatch(
        agentApi.util.prefetch("getPaymentRate", undefined, { force: false }),
      );
    } else if (href === "/sub-agents") {
      dispatch(
        agentApi.util.prefetch("getSubAgents", undefined, { force: false }),
      );
    }
  }

  return (
    <aside className="sticky top-0 flex h-screen w-[240px] shrink-0 flex-col border-r border-[#2a2418] bg-[#0a0a0a]">
      <div className="flex shrink-0 items-center gap-2.5 border-b border-[#2a2418] px-4 py-4">
        <SdLogo size={36} />
        <div className="min-w-0 leading-tight">
          <p className="font-[family-name:var(--font-cinzel)] text-[0.72rem] font-semibold tracking-[0.08em] text-[#e8c547]">
            SHWE DUNN
          </p>
          <p className="text-[0.58rem] font-semibold tracking-[0.18em] text-[#d4af37]/85]">
            AGENT PORTAL
          </p>
        </div>
      </div>

      <nav className="flex shrink-0 flex-col gap-1.5 px-3 py-4">
        {nav.map((item) => {
          const active =
            (pendingHref ?? pathname) === item.href ||
            (pendingHref ?? pathname).startsWith(`${item.href}/`);
          return (
            <button
              key={item.href}
              type="button"
              onMouseEnter={() => warmRoute(item.href)}
              onFocus={() => warmRoute(item.href)}
              onClick={() => navigate(item.href)}
              className={`flex items-center rounded-lg px-3 py-3 text-left text-[0.75rem] font-semibold tracking-[0.14em] transition ${
                active
                  ? "border border-[#2ecc71]/45 bg-[rgba(22,90,50,0.35)] text-[#7dffa3]"
                  : "border border-transparent text-[#c4b48a] hover:text-[#e8c547]"
              }`}
            >
              {item.label}
              {pendingHref === item.href ? (
                <span
                  className="ml-auto size-2 shrink-0 animate-pulse rounded-full bg-current"
                  aria-hidden
                />
              ) : null}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-[#2a2418] px-4 py-4">
        <p className="truncate text-sm font-semibold text-[#f5efe0]">
          {agent?.displayName || agent?.username}
        </p>
        <p className="mt-0.5 text-[0.65rem] tracking-[0.12em] text-[#8a8070]">
          {(agent?.role || "").replace("_", " ").toUpperCase()}
        </p>
      </div>
    </aside>
  );
}
