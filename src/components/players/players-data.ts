import type { AgentPlayer } from "@/store/api/agentApi";

export type PlayerStatus = "Active" | "Blocked";

export type PlayerRow = {
  id: number;
  username: string;
  nick: string;
  country: string | null;
  registered: string;
  balanceUsd: number;
  status: PlayerStatus;
  isBlocked: boolean;
};

export function mapAgentPlayerToRow(p: AgentPlayer): PlayerRow {
  const balanceUsd = Number(p.wallet?.realBalance ?? 0);
  return {
    id: p.id,
    username: p.username,
    nick: p.nickname,
    country: null,
    registered: formatRegistered(p.createdAt),
    balanceUsd: Number.isFinite(balanceUsd) ? balanceUsd : 0,
    status: p.isBlocked ? "Blocked" : "Active",
    isBlocked: p.isBlocked,
  };
}

function formatRegistered(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
