"use client";

import { useEffect, useRef } from "react";
import { Provider } from "react-redux";
import { makeStore, AppStore } from "./store";
import { hydrateAuth } from "./features/auth/authSlice";
import { loadAuthSession } from "@/lib/auth-storage";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const storeRef = useRef<AppStore | null>(null);
  if (!storeRef.current) {
    storeRef.current = makeStore();
  }

  useEffect(() => {
    const saved = loadAuthSession();
    storeRef.current?.dispatch(
      hydrateAuth(
        saved
          ? {
              accessToken: saved.accessToken,
              refreshToken: saved.refreshToken,
              agent: saved.agent,
              remember: saved.remember,
            }
          : {
              accessToken: null,
              refreshToken: null,
              agent: null,
              remember: true,
            },
      ),
    );
  }, []);

  return <Provider store={storeRef.current}>{children}</Provider>;
}
