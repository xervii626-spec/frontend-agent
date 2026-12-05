"use client";

export type BigWinDetail = {
  id: number;
  playerId: number;
  username: string;
  nickname: string;
  amountUsd: string;
  amountMmk: string;
  rateUsed?: string | null;
  gameId: number | null;
  gameName?: string | null;
  gameLabel?: string | null;
  createdAt: string;
};

type Props = {
  win: BigWinDetail;
  onClose: () => void;
};

export function BigWinDetailModal({ win, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="big-win-detail-title"
        className="w-full max-w-lg rounded-xl border border-[#d4af37]/45 bg-[#0c0c0c] p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              id="big-win-detail-title"
              className="font-[family-name:var(--font-cinzel)] text-lg tracking-[0.12em] text-[#e8c547]"
            >
              BIG WIN DETAIL
            </h3>
            <p className="mt-1 text-sm text-[#9a9280]">
              Event #{win.id} · {formatWhen(win.createdAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#9a9280] hover:text-[#e8c547]"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <Section title="PLAYER">
            <Row label="Nickname" value={win.nickname || "—"} />
            <Row label="Username" value={`@${win.username}`} />
            <Row label="Player ID" value={String(win.playerId)} />
          </Section>

          <Section title="WIN">
            <Row
              label="Amount (MMK)"
              value={`${fmt(win.amountMmk, 0)} MMK`}
              emphasis
            />
            <Row label="Amount (USD)" value={`${fmt(win.amountUsd, 4)} USD`} />
            {win.rateUsed != null && win.rateUsed !== "" ? (
              <Row label="Rate used" value={fmt(win.rateUsed, 4)} />
            ) : null}
          </Section>

          <Section title="GAME">
            <Row
              label="Game"
              value={
                win.gameName ||
                win.gameLabel ||
                (win.gameId != null ? `Game #${win.gameId}` : "Unknown")
              }
              emphasis
            />
            <Row
              label="Game ID"
              value={win.gameId != null ? String(win.gameId) : "—"}
            />
          </Section>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-md border border-[#3a3220] px-3 py-2.5 text-sm text-[#c5bba3] hover:border-[#d4af37]/40"
        >
          Close
        </button>
      </div>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-[#2a2418] bg-[#101010] px-3 py-2.5">
      <p className="mb-2 text-[0.68rem] font-semibold tracking-[0.14em] text-[#d4af37]">
        {title}
      </p>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function Row({
  label,
  value,
  emphasis,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 text-sm">
      <span className="text-[#8a8070]">{label}</span>
      <span
        className={`text-right tabular-nums ${
          emphasis ? "font-semibold text-[#e8c547]" : "text-[#f5efe0]"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function fmt(value: string, digits = 2) {
  const n = Number(value);
  if (!Number.isFinite(n)) return value;
  return n.toLocaleString("en-US", { maximumFractionDigits: digits });
}

function formatWhen(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}
