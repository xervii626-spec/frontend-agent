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
    getAgentLeaderboard: build.query<
      {
        metric: "win" | "bet" | "net" | "biggest";
        period: "day" | "week" | "all";
        periodKey: string;
        mmkPerUsd: string;
        items: Array<{
          rank: number;
          playerId?: number;
          displayName: string;
          username?: string;
          valueUsd: string;
          valueMmk: string;
        }>;
      },
      {
        metric?: "win" | "bet" | "net" | "biggest";
        period?: "day" | "week" | "all";
        limit?: number;
      }
    >({
      query: ({ metric = "win", period = "day", limit = 50 }) => ({
        url: "/agent/leaderboard",
        params: { metric, period, limit },
      }),
      providesTags: ["AgentLeaderboard"],
    }),
    getPaymentRate: build.query<
      { mmkPerUsd: string; walletCurrency: string; displayCurrency: string },
      void
    >({
      query: () => "/agent/payments/rate",
      providesTags: ["AgentPayments"],
    }),
    getAgentPayments: build.query<
      { page: number; limit: number; total: number; items: AgentPayment[] },
      { status?: string; page?: number; limit?: number } | void
    >({
      query: (params) => ({
        url: "/agent/payments",
        params: {
          status: params?.status,
          page: params?.page ?? 1,
          limit: params?.limit ?? 20,
        },
      }),
      providesTags: ["AgentPayments"],
    }),
    createAgentPayment: build.mutation<
      AgentPayment,
      {
        playerId: number;
        type: "deposit" | "withdraw";
        amountMmk: string;
        method?: string;
        reference?: string;
        note?: string;
      }
    >({
      query: (body) => ({
        url: "/agent/payments",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AgentPayments"],
    }),
    approveAgentPayment: build.mutation<
      { payment: AgentPayment; balance?: { realBalance: string } },
      { id: number; note?: string }
    >({
      query: ({ id, note }) => ({
        url: `/agent/payments/${id}/approve`,
        method: "POST",
        body: { note },
      }),
      invalidatesTags: ["AgentPayments", "AgentPlayers"],
    }),
    rejectAgentPayment: build.mutation<
      AgentPayment,
      { id: number; note?: string }
    >({
      query: ({ id, note }) => ({
        url: `/agent/payments/${id}/reject`,
        method: "POST",
        body: { note },
      }),
      invalidatesTags: ["AgentPayments"],
    }),
    cancelAgentPayment: build.mutation<AgentPayment, number>({
      query: (id) => ({
        url: `/agent/payments/${id}/cancel`,
        method: "POST",
      }),
      invalidatesTags: ["AgentPayments"],
    }),
  }),
});

export type AgentPayment = {
  id: number;
  requesterId: number;
  masterId: number;
  playerId: number;
  type: "deposit" | "withdraw" | string;
  status: "pending" | "approved" | "rejected" | "cancelled" | string;
  amountMmk: string;
  amountUsd: string;
  rateUsed: string;
  method: string | null;
  reference: string | null;
  requesterNote: string | null;
  reviewerNote: string | null;
  reviewedById: number | null;
  reviewedAt: string | null;
  createdAt: string;
  player?: { id: number; username: string; nickname: string };
  requester?: { id: number; username: string; displayName: string };
};

export const {
  useGetSummaryQuery,
  useGetActivityQuery,
  useGetPlayersQuery,
  useCreatePlayerMutation,
  useAdjustBalanceMutation,
  useGetSubAgentsQuery,
  useCreateSubAgentMutation,
  useGetAgentBigWinsQuery,
  useGetAgentLeaderboardQuery,
  useGetPaymentRateQuery,
  useGetAgentPaymentsQuery,
  useCreateAgentPaymentMutation,
  useApproveAgentPaymentMutation,
  useRejectAgentPaymentMutation,
  useCancelAgentPaymentMutation,
} = agentApi;
