"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Old sub→master request flow removed — use PLAYER $$. */
export default function PaymentsRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/player-payments");
  }, [router]);

  return (
    <div className="flex min-h-[30vh] flex-col items-center justify-center gap-3">
      <span className="size-8 animate-spin rounded-full border-2 border-[#d4af37]/25 border-t-[#d4af37]" />
      <p className="text-sm tracking-[0.16em] text-[#d4af37]">
        Redirecting to player payments…
      </p>
    </div>
  );
}
