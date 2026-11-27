"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";

type NavTransitionContextValue = {
  pendingHref: string | null;
  navigate: (href: string) => void;
  prefetch: (href: string) => void;
  isNavigating: boolean;
};

const NavTransitionContext = createContext<NavTransitionContextValue | null>(
  null,
);

export function NavTransitionProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    if (!pendingHref) return;
    if (pathname === pendingHref || pathname.startsWith(`${pendingHref}/`)) {
      setPendingHref(null);
    }
  }, [pathname, pendingHref]);

  const prefetch = useCallback(
    (href: string) => {
      router.prefetch(href);
    },
    [router],
  );

  const navigate = useCallback(
    (href: string) => {
      if (pathname === href || pathname.startsWith(`${href}/`)) return;
      setPendingHref(href);
      router.prefetch(href);
      router.push(href);
    },
    [pathname, router],
  );

  const value = useMemo(
    () => ({
      pendingHref,
      navigate,
      prefetch,
      isNavigating: Boolean(pendingHref && pendingHref !== pathname),
    }),
    [navigate, pathname, pendingHref, prefetch],
  );

  return (
    <NavTransitionContext.Provider value={value}>
      {children}
      {value.isNavigating ? (
        <div
          className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-[2px] overflow-hidden"
          aria-hidden
        >
          <div className="sd-nav-progress h-full w-1/3 bg-[#d4af37]" />
        </div>
      ) : null}
    </NavTransitionContext.Provider>
  );
}

export function useNavTransition() {
  const ctx = useContext(NavTransitionContext);
  if (!ctx) {
    throw new Error("useNavTransition must be used inside NavTransitionProvider");
  }
  return ctx;
}

export function PageOpening() {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3">
      <span className="size-8 animate-spin rounded-full border-2 border-[#d4af37]/25 border-t-[#d4af37]" />
      <p className="text-sm tracking-[0.16em] text-[#d4af37]">Opening…</p>
    </div>
  );
}
