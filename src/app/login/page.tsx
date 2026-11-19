"use client";

import { GuestOnly } from "@/components/auth/GuestOnly";
import { AgentLoginForm } from "@/components/auth/AgentLoginForm";

export default function AgentLoginPage() {
  return (
    <GuestOnly>
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#050505] px-4 py-10">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(ellipse at 30% 20%, rgba(212,175,55,0.15), transparent 50%), radial-gradient(ellipse at 70% 80%, rgba(22,90,50,0.2), transparent 45%)",
          }}
        />
        <AgentLoginForm />
      </div>
    </GuestOnly>
  );
}
