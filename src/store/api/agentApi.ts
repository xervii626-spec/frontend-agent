import { baseApi } from "./baseApi";

export type WinLoseSummary = {
  playerCount: number;
  pendingDeposits: number;
  pendingWithdrawals: number;
  totalBetUsd: string;
  totalWinUsd: string;
  totalBetMmk: string;
  totalWinMmk: string;
  netUsd: string;
  netMmk: string;
  mmkPerUsd: string;
  walletCurrency?: string;
  displayCurrency?: string;
};

export type ActivityItem = {
  id: number;
  createdAt: string;
  playerId: number;
  username: string;
  nickname: string;
  kind: "Win" | "Lose" | string;
  activity?: "Bet" | "Win" | string;
  direction?: string;
  amountUsd: string;
  amountMmk: string;
  feeUsd?: string | null;
  feeMmk?: string | null;
  feePercent?: string | null;
  gameId: number | null;
  status: string;
  statusLabel?: string;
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
      providesTags: ["AgentSummary"],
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
      providesTags: ["AgentActivity"],
    }),
    getPlayers: build.query<
      {
        page: number;
        limit: number;
        total: number;
        items: AgentPlayer[];
      },
      {
        page?: number;
        limit?: number;
        search?: string;
        blocked?: "true" | "false";
      } | void
    >({
      query: (params) => ({
        url: "/agent/players",
        params: {
          page: params?.page ?? 1,
          limit: params?.limit ?? 20,
          ...(params?.search ? { search: params.search } : {}),
          ...(params?.blocked ? { blocked: params.blocked } : {}),
        },
      }),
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
      invalidatesTags: ["AgentPlayers", "AgentSummary"],
    }),
    updatePlayer: build.mutation<
      AgentPlayer,
      {
        id: number;
        username?: string;
        nickname?: string;
        password?: string;
        country?: string;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/agent/players/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["AgentPlayers"],
    }),
    adjustBalance: build.mutation<
      {
        playerId: number;
        direction: string;
        amount: string;
        balance: { realBalance: string; bonusMoney: string };
      },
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
          role?: string;
          isActive: boolean;
          playerCount: number;
          createdAt?: string;
          balanceMmk: string;
        }>;
      },
      void
    >({
      query: () => "/agent/sub-agents",
      providesTags: ["AgentSubs"],
    }),
    createSubAgent: build.mutation<
      unknown,
      {
        username: string;
        displayName: string;
        password: string;
        initialBalanceMmk: string;
      }
    >({
      query: (body) => ({
        url: "/agent/sub-agents",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AgentSubs", "AgentMe"],
    }),
    updateSubAgent: build.mutation<
      unknown,
      {
        id: number;
        username?: string;
        displayName?: string;
        password?: string;
        isActive?: boolean;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/agent/sub-agents/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["AgentSubs"],
    }),
    adjustSubAgentBalance: build.mutation<
      { id: number; balanceMmk: string; masterBalanceMmk?: string },
      {
        id: number;
        direction: "credit" | "debit";
        amountMmk: string;
        note?: string;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/agent/sub-agents/${id}/adjust-balance`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["AgentSubs", "AgentBalanceRequests", "AgentMe"],
    }),
    getBalanceRequests: build.query<
      {
        page: number;
        limit: number;
        total: number;
        items: Array<{
          id: number;
          subAgentId: number;
          masterId: number;
          amountMmk: string;
          status: string;
          note: string | null;
          reviewerNote: string | null;
          reviewedAt: string | null;
          createdAt: string;
          subAgent: {
            id: number;
            username: string | null;
            displayName: string | null;
            balanceMmk: string | null;
          } | null;
        }>;
      },
      { status?: string; page?: number; limit?: number } | void
    >({
      query: (params) => ({
        url: "/agent/balance-requests",
        params: {
          status: params?.status,
          page: params?.page ?? 1,
          limit: params?.limit ?? 20,
        },
      }),
      providesTags: ["AgentBalanceRequests"],
    }),
    createBalanceRequest: build.mutation<
      unknown,
      { amountMmk: string; note?: string }
    >({
      query: (body) => ({
        url: "/agent/balance-requests",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AgentBalanceRequests", "AgentMe"],
    }),
    approveBalanceRequest: build.mutation<
      unknown,
      { id: number; note?: string }
    >({
      query: ({ id, note }) => ({
        url: `/agent/balance-requests/${id}/approve`,
        method: "POST",
        body: { note },
      }),
      invalidatesTags: ["AgentBalanceRequests", "AgentSubs", "AgentMe"],
    }),
    rejectBalanceRequest: build.mutation<
      unknown,
      { id: number; note?: string }
    >({
      query: ({ id, note }) => ({
        url: `/agent/balance-requests/${id}/reject`,
        method: "POST",
        body: { note },
      }),
      invalidatesTags: ["AgentBalanceRequests"],
    }),
    getMasterBalanceRequests: build.query<
      {
        page: number;
        limit: number;
        total: number;
        items: Array<{
          id: number;
          masterId: number;
          amountMmk: string;
          status: string;
          note: string | null;
          reviewerNote: string | null;
          reviewedAt: string | null;
          createdAt: string;
          master: {
            id: number;
            username: string | null;
            displayName: string | null;
            balanceMmk: string | null;
          } | null;
        }>;
      },
      { status?: string; page?: number; limit?: number } | void
    >({
      query: (params) => ({
        url: "/agent/master-balance-requests",
        params: {
          status: params?.status,
          page: params?.page ?? 1,
          limit: params?.limit ?? 20,
        },
      }),
      providesTags: ["AgentBalanceRequests"],
    }),
    createMasterBalanceRequest: build.mutation<
      unknown,
      { amountMmk: string; note?: string }
    >({
      query: (body) => ({
        url: "/agent/master-balance-requests",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AgentBalanceRequests", "AgentMe"],
    }),
    getAgentBigWins: build.query<
      {
        page: number;
        limit: number;
        total: number;
        items: Array<{
          id: number;
          playerId: number;
          username: string;
          nickname: string;
          amountUsd: string;
          amountMmk: string;
          rateUsed?: string;
          gameId: number | null;
          gameName?: string | null;
          gameLabel?: string | null;
          agentId?: number | null;
          createdAt: string;
        }>;
      },
      { page?: number; limit?: number } | void
    >({
      query: (params) => ({
        url: "/agent/big-wins",
        params: {
          page: params?.page ?? 1,
          limit: params?.limit ?? 20,
        },
      }),
      providesTags: ["AgentBigWins"],
    }),
    getAgentLeaderboard: build.query<
      {
        metric: "win" | "bet" | "net" | "biggest";
        period: "day" | "week" | "all" | "custom";
        periodKey: string;
        startDate?: string | null;
        endDate?: string | null;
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
        startDate?: string;
        endDate?: string;
        limit?: number;
      }
    >({
      query: ({
        metric = "win",
        period = "day",
        startDate,
        endDate,
        limit = 50,
      }) => ({
        url: "/agent/leaderboard",
        params: startDate
          ? {
              metric,
              startDate,
              ...(endDate ? { endDate } : {}),
              limit,
            }
          : { metric, period, limit },
      }),
      providesTags: ["AgentLeaderboard"],
    }),
    getAgentSummaries: build.query<
      {
        period: "day" | "week" | "month";
        page: number;
        limit: number;
        total: number;
        mmkPerUsd: string;
        timezone: string;
        items: Array<{
          periodKey: string;
          label: string;
          startKey: string;
          endKey: string;
          totalBetMmk: string;
          totalWinMmk: string;
          agentResultMmk: string;
          totalWinFeeUsd: string;
          totalDepositFeeUsd: string;
          totalFeeMmk: string;
          totalDepositUsd: string;
          betCount: number;
          winCount: number;
          depositCount: number;
        }>;
      },
      {
        period?: "day" | "week" | "month";
        date?: string;
        agentId?: number;
        page?: number;
        limit?: number;
      }
    >({
      query: (params) => ({
        url: "/agent/summaries",
        params: {
          period: params.period ?? "day",
          date: params.date || undefined,
          agentId: params.agentId,
          page: params.page ?? 1,
          limit: params.limit ?? 20,
        },
      }),
      providesTags: ["AgentSummaries"],
    }),
    getPaymentRate: build.query<
      { mmkPerUsd: string; walletCurrency: string; displayCurrency: string },
      void
    >({
      query: () => "/agent/payments/rate",
      providesTags: ["AgentRate"],
    }),
    getPaymentMethods: build.query<
      { items: AgentPaymentMethod[] },
      { type?: "deposit" | "withdraw" } | void
    >({
      query: (params) => ({
        url: "/agent/payment-methods",
        params: { type: params?.type },
      }),
      providesTags: ["AgentPaymentMethods"],
    }),
    createPaymentMethod: build.mutation<
      AgentPaymentMethod,
      {
        type: "deposit" | "withdraw";
        name: string;
        phone?: string;
        accountName?: string;
        logoUrl?: string;
      }
    >({
      query: (body) => ({
        url: "/agent/payment-methods",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AgentPaymentMethods"],
    }),
    updatePaymentMethod: build.mutation<
      AgentPaymentMethod,
      {
        id: number;
        body: {
          name?: string;
          phone?: string | null;
          accountName?: string | null;
          isActive?: boolean;
          logoUrl?: string | null;
        };
      }
    >({
      query: ({ id, body }) => ({
        url: `/agent/payment-methods/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["AgentPaymentMethods"],
    }),
    deletePaymentMethod: build.mutation<AgentPaymentMethod, number>({
      query: (id) => ({
        url: `/agent/payment-methods/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["AgentPaymentMethods"],
    }),
    getPlayerPayments: build.query<
      {
        page: number;
        limit: number;
        total: number;
        items: PlayerPaymentRequest[];
      },
      { status?: string; type?: string; page?: number; limit?: number } | void
    >({
      query: (params) => ({
        url: "/agent/player-payments",
        params: {
          status: params?.status,
          type: params?.type,
          page: params?.page ?? 1,
          limit: params?.limit ?? 50,
        },
      }),
      providesTags: ["AgentPlayerPayments"],
    }),
    approvePlayerPayment: build.mutation<
      { payment: PlayerPaymentRequest },
      { id: number; note?: string }
    >({
      query: ({ id, note }) => ({
        url: `/agent/player-payments/${id}/approve`,
        method: "POST",
        body: { note },
      }),
      // SSE also refreshes lists; keep mutation tags narrow to avoid storms.
      invalidatesTags: [
        "AgentPlayerPayments",
        "AgentPlayers",
        "AgentSummary",
        "AgentSubs",
        "AgentMe",
      ],
    }),
    rejectPlayerPayment: build.mutation<
      PlayerPaymentRequest,
      { id: number; note?: string }
    >({
      query: ({ id, note }) => ({
        url: `/agent/player-payments/${id}/reject`,
        method: "POST",
        body: { note },
      }),
      invalidatesTags: ["AgentPlayerPayments", "AgentSummary"],
    }),
  }),
});

export type AgentPaymentMethod = {
  id: number;
  agentId: number;
  type: "deposit" | "withdraw" | string;
  name: string;
  phone: string | null;
  accountName: string | null;
  logoUrl?: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
};

export type PlayerPaymentRequest = {
  id: number;
  playerId: number;
  agentId: number | null;
  methodId: number | null;
  type: "deposit" | "withdraw" | string;
  status: string;
  amountMmk: string;
  amountUsd: string;
  method: string | null;
  methodPhone: string | null;
  reference: string | null;
  playerNote: string | null;
  createdAt: string;
  player?: { id: number; username: string; nickname: string };
  agent?: {
    id: number;
    username: string;
    displayName: string;
  } | null;
};

export const {
  useGetSummaryQuery,
  useGetActivityQuery,
  useGetPlayersQuery,
  useCreatePlayerMutation,
  useUpdatePlayerMutation,
  useAdjustBalanceMutation,
  useGetSubAgentsQuery,
  useCreateSubAgentMutation,
  useUpdateSubAgentMutation,
  useAdjustSubAgentBalanceMutation,
  useGetBalanceRequestsQuery,
  useCreateBalanceRequestMutation,
  useApproveBalanceRequestMutation,
  useRejectBalanceRequestMutation,
  useGetMasterBalanceRequestsQuery,
  useCreateMasterBalanceRequestMutation,
  useGetAgentBigWinsQuery,
  useGetAgentLeaderboardQuery,
  useGetAgentSummariesQuery,
  useGetPaymentRateQuery,
  useGetPaymentMethodsQuery,
  useCreatePaymentMethodMutation,
  useUpdatePaymentMethodMutation,
  useDeletePaymentMethodMutation,
  useGetPlayerPaymentsQuery,
  useApprovePlayerPaymentMutation,
  useRejectPlayerPaymentMutation,
} = agentApi;
