"use client";

import { AuthGuard } from "@/components/auth/AuthGuard";
import { AdminShell } from "@/components/layout/AdminShell";
import { AgentHeader } from "@/components/layout/AgentHeader";

export default function OpsLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <AdminShell>
        <AgentHeader />
        <main className="flex-1 px-5 py-5 md:px-7 md:py-6">{children}</main>
      </AdminShell>
    </AuthGuard>
  );
}
