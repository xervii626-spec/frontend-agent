"use client";

import { AuthGuard } from "@/components/auth/AuthGuard";
import { AdminShell } from "@/components/layout/AdminShell";
import { AgentHeader } from "@/components/layout/AgentHeader";
import { BigWinToastHost } from "@/components/ui/BigWinToastHost";
import { NavTransitionProvider } from "@/components/layout/NavTransition";
import { useAgentRealtime } from "@/hooks/useAgentRealtime";

function OpsRealtimeBridge({ children }: { children: React.ReactNode }) {
  const { bigWinToasts, dismissBigWin } = useAgentRealtime();
  return (
    <>
      {children}
      <BigWinToastHost toasts={bigWinToasts} onDismiss={dismissBigWin} />
    </>
  );
}

function OpsMain({ children }: { children: React.ReactNode }) {
  // Keep children mounted during nav so RTK Query subscriptions stay warm.
  // Progress bar lives in NavTransitionProvider.
  return (
    <main className="flex min-h-0 flex-1 flex-col px-5 py-5 md:px-7 md:py-6">
      {children}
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
