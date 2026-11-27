"use client";

import { useEffect, useRef } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { baseApi, resolveApiBase } from "@/store/api/baseApi";

type AgentSsePayload = {
  type?: "payment" | "activity" | string;
  action?: string;
  at?: string;
};

/**
 * Agent SSE via short ticket. Payment updates are instant (no throttle).
 */
export function useAgentRealtime() {
  const dispatch = useAppDispatch();
  const token = useAppSelector((s) => s.auth.accessToken);
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (!token) {
      esRef.current?.close();
      esRef.current = null;
      return;
    }

    let cancelled = false;
    let es: EventSource | null = null;
    let renewTimer: ReturnType<typeof setTimeout> | null = null;

    async function connect() {
      try {
        const base = resolveApiBase();
        const res = await fetch(`${base}/agent/events/ticket`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
        if (!res.ok) return;
        const body = (await res.json()) as { ticket?: string };
        if (!body.ticket || cancelled) return;

        es = new EventSource(
          `${base}/agent/events?ticket=${encodeURIComponent(body.ticket)}`,
        );
        esRef.current = es;

        es.onmessage = (msg) => {
          let payload: AgentSsePayload = {};
          try {
            payload = JSON.parse(msg.data) as AgentSsePayload;
          } catch {
            return;
          }
          if (payload.type === "payment") {
            // Instant: refresh payment lists + player balances right away.
            dispatch(
              baseApi.util.invalidateTags(["AgentPayments", "AgentPlayers"]),
            );
          }
        };

        renewTimer = setTimeout(() => {
          es?.close();
          if (!cancelled) void connect();
        }, 50_000);
      } catch {
        // ignore; reconnect on next effect/token change
      }
    }

    void connect();

    return () => {
      cancelled = true;
      if (renewTimer) clearTimeout(renewTimer);
      es?.close();
      if (esRef.current === es) esRef.current = null;
    };
  }, [token, dispatch]);
}
