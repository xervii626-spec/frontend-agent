"use client";

import { useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { clearCredentials } from "@/store/features/auth/authSlice";
import { clearAuthSession } from "@/lib/auth-storage";
import { useAgentLogoutMutation } from "@/store/api/authApi";

export function AgentHeader() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const agent = useAppSelector((s) => s.auth.agent);
  const [logout, { isLoading }] = useAgentLogoutMutation();

  async function onLogout() {
    try {
      await logout().unwrap();
    } catch {
      // clear local anyway
    }
    dispatch(clearCredentials());
    clearAuthSession();
    router.replace("/login");
  }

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
        <button
          type="button"
          onClick={onLogout}
          disabled={isLoading}
          className="rounded-md border border-[#d4af37]/40 px-3 py-2 text-xs font-semibold tracking-[0.1em] text-[#e8c547] disabled:opacity-50"
        >
          {isLoading ? "…" : `LOG OUT · ${(agent?.username || "").toUpperCase()}`}
        </button>
      </div>
    </header>
  );
}
