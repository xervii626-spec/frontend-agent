"use client";

import { AuthGuard } from "@/components/auth/AuthGuard";
import { AdminShell } from "@/components/layout/AdminShell";
import { AgentHeader } from "@/components/layout/AgentHeader";
import {
  NavTransitionProvider,
  PageOpening,
  useNavTransition,
} from "@/components/layout/NavTransition";
import { useAgentRealtime } from "@/hooks/useAgentRealtime";

function OpsRealtimeBridge({ children }: { children: React.ReactNode }) {
  useAgentRealtime();
  return <>{children}</>;
}

function OpsMain({ children }: { children: React.ReactNode }) {
  const { isNavigating } = useNavTransition();
  return (
    <main className="flex-1 px-5 py-5 md:px-7 md:py-6">
      {isNavigating ? <PageOpening /> : children}
    </main>
  );
}

export default function OpsLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <OpsRealtimeBridge>
        <NavTransitionProvider>
          <AdminShell>
            <AgentHeader />
            <OpsMain>{children}</OpsMain>
          </AdminShell>
        </NavTransitionProvider>
      </OpsRealtimeBridge>
    </AuthGuard>
  );
}
