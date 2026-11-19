import { baseApi } from "./baseApi";
import type { StoredAgent } from "@/lib/auth-storage";

export type AgentLoginResponse = {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  agent: StoredAgent;
};

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    agentLogin: build.mutation<
      AgentLoginResponse,
      { username: string; password: string }
    >({
      query: (body) => ({
        url: "/agent/auth/login",
        method: "POST",
        body,
      }),
    }),
    agentMe: build.query<StoredAgent & { isActive?: boolean }, void>({
      query: () => "/agent/auth/me",
      providesTags: ["AgentMe"],
    }),
    agentLogout: build.mutation<{ success: boolean }, void>({
      query: () => ({
        url: "/agent/auth/logout",
        method: "POST",
      }),
      invalidatesTags: ["AgentMe"],
    }),
  }),
});

export const {
  useAgentLoginMutation,
  useAgentMeQuery,
  useAgentLogoutMutation,
} = authApi;
