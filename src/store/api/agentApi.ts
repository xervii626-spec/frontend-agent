import { baseApi } from "./baseApi";

export type WinLoseSummary = {
  playerCount: number;
  totalBetUsd: string;
  totalWinUsd: string;
  totalBetMmk: string;
  totalWinMmk: string;
  netUsd: string;
  netMmk: string;
  mmkPerUsd: string;
};

export type ActivityItem = {
  id: number;
  createdAt: string;
  playerId: number;
  username: string;
  nickname: string;
  kind: "Win" | "Lose" | string;
  amountUsd: string;
  amountMmk: string;
  gameId: number | null;
  status: string;
};

export type AgentPlayer = {
  id: number;
  username: string;
  nickname: string;
  isBlocked: boolean;
  agentId: number | null;
  createdAt: string;
  wallet: { realBalance: string; bonusMoney: string } | null;
};

export const agentApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getSummary: build.query<WinLoseSummary, void>({
      query: () => "/agent/dashboard/summary",
      providesTags: ["AgentDashboard"],
    }),
    getActivity: build.query<
      { page: number; limit: number; total: number; items: ActivityItem[] },
      { page?: number; limit?: number } | void
    >({
      query: (params) => ({
        url: "/agent/dashboard/activity",
        params: {
          page: params?.page ?? 1,
          limit: params?.limit ?? 20,
        },
      }),
      providesTags: ["AgentDashboard"],
    }),
    getPlayers: build.query<
      { total: number; items: AgentPlayer[] },
      void
    >({
      query: () => ({ url: "/agent/players", params: { page: 1, limit: 100 } }),
      providesTags: ["AgentPlayers"],
    }),
    createPlayer: build.mutation<
      AgentPlayer,
      { username: string; nickname: string; password: string; country?: string }
    >({
      query: (body) => ({
        url: "/agent/players",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AgentPlayers", "AgentDashboard"],
    }),
    adjustBalance: build.mutation<
      unknown,
      {
        id: number;
        direction: "credit" | "debit";
        amount: string;
        note?: string;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/agent/players/${id}/adjust-balance`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["AgentPlayers"],
    }),
    getSubAgents: build.query<
      {
        items: Array<{
          id: number;
          username: string;
          displayName: string;
          isActive: boolean;
          playerCount: number;
        }>;
      },
      void
    >({
      query: () => "/agent/sub-agents",
      providesTags: ["AgentSubs"],
    }),
    createSubAgent: build.mutation<
      unknown,
      { username: string; displayName: string; password: string }
    >({
      query: (body) => ({
        url: "/agent/sub-agents",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AgentSubs"],
    }),
    getAgentBigWins: build.query<
      {
        items: Array<{
          id: number;
          playerId: number;
          username: string;
          nickname: string;
          amountMmk: string;
          gameId: number | null;
          createdAt: string;
        }>;
      },
      void
    >({
      query: () => ({ url: "/agent/big-wins", params: { limit: 20 } }),
      providesTags: ["AgentBigWins"],
    }),
  }),
});

export const {
  useGetSummaryQuery,
  useGetActivityQuery,
  useGetPlayersQuery,
  useCreatePlayerMutation,
  useAdjustBalanceMutation,
  useGetSubAgentsQuery,
  useCreateSubAgentMutation,
  useGetAgentBigWinsQuery,
} = agentApi;
