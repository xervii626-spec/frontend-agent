"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { SdLogo } from "@/components/brand/SdLogo";
import { useAgentLoginMutation } from "@/store/api/authApi";
import { useAppDispatch } from "@/store/hooks";
import { setCredentials } from "@/store/features/auth/authSlice";
import { saveAuthSession } from "@/lib/auth-storage";

function parseApiError(err: unknown): string {
  if (!err || typeof err !== "object") return "Login failed.";
  const e = err as {
    status?: number | string;
    data?: { message?: string | string[] };
  };
  const msg = e.data?.message;
  if (Array.isArray(msg)) return msg.join(", ");
  if (typeof msg === "string") return msg;
  if (e.status === "FETCH_ERROR") return "Cannot reach API.";
  return "Invalid agent credentials";
}

export function AgentLoginForm() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [login, { isLoading }] = useAgentLoginMutation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(
    () => username.trim().length >= 3 && password.length >= 6 && !isLoading,
    [username, password, isLoading],
  );

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!canSubmit) return;
    try {
      const res = await login({
        username: username.trim(),
        password,
      }).unwrap();
      if (!res.refreshToken) {
        setError("Login response missing refresh token. Update the API.");
        return;
      }
      const agent = {
        id: res.agent.id,
        username: res.agent.username,
        displayName: res.agent.displayName,
        role: res.agent.role,
        parentId: res.agent.parentId ?? null,
      };
      dispatch(
        setCredentials({
          accessToken: res.accessToken,
          refreshToken: res.refreshToken,
          agent,
          remember,
        }),
      );
      saveAuthSession({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        agent,
        remember,
      });
      router.replace("/dashboard");
    } catch (err) {
      setError(parseApiError(err));
    }
  }

  return (
    <div className="sd-admin-card relative w-full max-w-[480px] rounded-[20px] border border-[#d4af37]/80 bg-[rgba(8,8,8,0.45)] px-8 py-9 backdrop-blur-[30px]">
      <div className="mb-6 flex flex-col items-center text-center">
        <SdLogo size={56} />
        <h1 className="mt-4 font-[family-name:var(--font-cinzel)] text-xl tracking-[0.14em] text-[#e8c547]">
          AGENT ACCESS
        </h1>
        <p className="mt-1 text-[0.7rem] tracking-[0.18em] text-[#9a9080]">
          MASTER / SUB PORTAL
        </p>
      </div>

      {error ? (
        <p className="mb-4 rounded-lg border border-[#e74c3c]/40 bg-[rgba(120,30,30,0.25)] px-3 py-2 text-sm text-[#ff8f8f]">
          {error}
        </p>
      ) : null}

      <form onSubmit={onSubmit} className="space-y-3.5">
        <label className="block">
          <span className="mb-1 block text-[0.68rem] font-semibold tracking-[0.12em] text-[#d4af37]">
            USERNAME
          </span>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded-md border border-[#3a3220] bg-[#101010] px-3 py-2.5 text-sm text-[#f5efe0]"
            autoComplete="username"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[0.68rem] font-semibold tracking-[0.12em] text-[#d4af37]">
            PASSWORD
          </span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md border border-[#3a3220] bg-[#101010] px-3 py-2.5 text-sm text-[#f5efe0]"
            autoComplete="current-password"
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-[#c5bba3]">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
          />
          Remember me
        </label>
        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full rounded-md bg-[linear-gradient(180deg,#e0c56a_0%,#d4af37_55%,#b8922a_100%)] py-3 text-sm font-extrabold tracking-[0.12em] text-[#1a1205] disabled:opacity-50"
        >
          {isLoading ? "SIGNING IN…" : "SIGN IN"}
        </button>
      </form>
    </div>
  );
}
