"use client";

import { FormEvent, useState } from "react";

export type SubAgentFormValues = {
  username: string;
  displayName: string;
  password: string;
  isActive?: boolean;
  /** Create only — starting float credit in MMK */
  initialBalanceMmk?: string;
};

type Props = {
  busy?: boolean;
  /** Master's available float — create deducts from this */
  availableBalanceMmk?: string | null;
  /** When set, the form edits this sub-agent instead of creating one */
  initial?: {
    username: string;
    displayName: string;
    isActive: boolean;
  } | null;
  onClose: () => void;
  onSubmit: (values: SubAgentFormValues) => Promise<void>;
};

export function SubAgentFormModal({
  busy,
  availableBalanceMmk,
  initial,
  onClose,
  onSubmit,
}: Props) {
  const isEdit = Boolean(initial);
  const [username, setUsername] = useState(initial?.username ?? "");
  const [displayName, setDisplayName] = useState(initial?.displayName ?? "");
  const [password, setPassword] = useState("");
  const [initialBalanceMmk, setInitialBalanceMmk] = useState("0");
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const user = username.trim();
    const name = displayName.trim();
    if (user.length < 3) {
      setError("Username must be at least 3 characters.");
      return;
    }
    if (name.length < 2) {
      setError("Display name is required.");
      return;
    }
    if (!isEdit && password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (isEdit && password.length > 0 && password.length < 6) {
      setError("New password must be at least 6 characters (or leave blank).");
      return;
    }
    if (!isEdit) {
      if (!/^\d+(\.\d{1,2})?$/.test(initialBalanceMmk.trim())) {
        setError("Initial balance must be a valid MMK amount (e.g. 500000).");
        return;
      }
      const want = Number(initialBalanceMmk);
      const have = Number(availableBalanceMmk ?? NaN);
      if (
        Number.isFinite(have) &&
        Number.isFinite(want) &&
        want > have + 1e-9
      ) {
        setError(
          `Not enough float (have ${have.toLocaleString("en-US")} MMK). Request more from admin first.`,
        );
        return;
      }
    }

    try {
      await onSubmit({
        username: user,
        displayName: name,
        password,
        isActive: isEdit ? isActive : undefined,
        initialBalanceMmk: isEdit ? undefined : initialBalanceMmk.trim(),
      });
      onClose();
    } catch (err) {
      setError(extractError(err));
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sub-agent-form-title"
        className="w-full max-w-md rounded-xl border border-[#d4af37]/45 bg-[#0c0c0c] p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              id="sub-agent-form-title"
              className="font-[family-name:var(--font-cinzel)] text-lg tracking-[0.12em] text-[#e8c547]"
            >
              {isEdit ? "EDIT SUB-AGENT" : "CREATE SUB-AGENT"}
            </h3>
            <p className="mt-1 text-sm text-[#9a9280]">
              {isEdit
                ? `Update ${initial?.username} details`
                : "Leaf agent — players only, no further agents"}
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <label className="block">
            <span className="mb-1 block text-[0.7rem] font-semibold tracking-[0.12em] text-[#d4af37]">
              USERNAME
            </span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-md border border-[#3a3220] bg-[#101010] px-3 py-2.5 text-sm text-[#f5efe0] disabled:opacity-60"
              disabled={busy || isEdit}
              autoComplete="off"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-[0.7rem] font-semibold tracking-[0.12em] text-[#d4af37]">
              DISPLAY NAME
            </span>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-md border border-[#3a3220] bg-[#101010] px-3 py-2.5 text-sm text-[#f5efe0]"
              disabled={busy}
              autoComplete="off"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-[0.7rem] font-semibold tracking-[0.12em] text-[#d4af37]">
              {isEdit ? "NEW PASSWORD (OPTIONAL)" : "PASSWORD"}
            </span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isEdit ? "Leave blank to keep current" : undefined}
              className="w-full rounded-md border border-[#3a3220] bg-[#101010] px-3 py-2.5 text-sm text-[#f5efe0] placeholder:text-[#6b6560]"
              disabled={busy}
              autoComplete="new-password"
            />
          </label>

          {!isEdit ? (
            <label className="block">
              <span className="mb-1 block text-[0.7rem] font-semibold tracking-[0.12em] text-[#d4af37]">
                INITIAL BALANCE (MMK) *
              </span>
              <input
                value={initialBalanceMmk}
                onChange={(e) =>
                  setInitialBalanceMmk(e.target.value.replace(/[^\d.]/g, ""))
                }
                placeholder="e.g. 500000"
                className="w-full rounded-md border border-[#d4af37]/45 bg-[#101010] px-3 py-2.5 text-sm text-[#f5efe0] placeholder:text-[#6b6560]"
                disabled={busy}
                inputMode="decimal"
                required
              />
              <p className="mt-1 text-[0.7rem] text-[#8a8070]">
                Taken from your float
                {availableBalanceMmk != null
                  ? ` (available ${Number(availableBalanceMmk).toLocaleString("en-US", { maximumFractionDigits: 2 })} MMK)`
                  : ""}
                . Use 0 if none yet.
              </p>
            </label>
          ) : (
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-[#3a3220] bg-[#101010] px-3 py-2.5">
              <span className="text-[0.7rem] font-semibold tracking-[0.12em] text-[#d4af37]">
                ACTIVE (CAN LOGIN)
              </span>
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                disabled={busy}
                className="size-4 accent-[#d4af37]"
              />
            </label>
          )}

          {error ? (
            <p className="rounded-md border border-[#e74c3c]/40 bg-[rgba(120,30,30,0.25)] px-3 py-2 text-sm text-[#ff8f8f]">
              {error}
            </p>
          ) : null}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-md border border-[#3a3220] px-3 py-2.5 text-sm text-[#c5bba3]"
              disabled={busy}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="flex-1 rounded-md bg-[linear-gradient(180deg,#e0c56a_0%,#d4af37_55%,#b8922a_100%)] px-3 py-2.5 text-sm font-extrabold tracking-[0.1em] text-[#1a1205] disabled:opacity-60"
            >
              {busy ? "SAVING…" : isEdit ? "SAVE CHANGES" : "CREATE"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function extractError(err: unknown): string {
  if (err && typeof err === "object" && "data" in err) {
    const data = (err as { data?: { message?: unknown } }).data;
    const message = data?.message;
    if (Array.isArray(message)) return message.join(", ");
    if (typeof message === "string" && message.trim()) return message;
  }
  return "Could not save sub-agent.";
}
