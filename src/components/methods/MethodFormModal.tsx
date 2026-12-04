"use client";

import { FormEvent, useRef, useState } from "react";
import { MethodLogo } from "@/components/methods/MethodLogo";
import { useAppSelector } from "@/store/hooks";
import { uploadMethodLogo } from "@/lib/uploadMethodLogo";
import { resolveMediaUrl } from "@/lib/media-url";

export type MethodFormValues = {
  type: "deposit" | "withdraw";
  name: string;
  phone?: string;
  accountName?: string;
  /**
   * undefined = leave existing logo unchanged (edit)
   * string = set/replace logo URL
   * null = clear logo
   */
  logoUrl?: string | null;
};

type Props = {
  defaultType?: "deposit" | "withdraw";
  busy?: boolean;
  /** When set, form edits this method */
  initial?: {
    type: "deposit" | "withdraw";
    name: string;
    phone?: string | null;
    accountName?: string | null;
    logoUrl?: string | null;
  } | null;
  onClose: () => void;
  onSubmit: (values: MethodFormValues) => Promise<void>;
};

export function MethodFormModal({
  defaultType = "deposit",
  busy,
  initial,
  onClose,
  onSubmit,
}: Props) {
  const isEdit = Boolean(initial);
  const accessToken = useAppSelector((s) => s.auth.accessToken);
  const [type, setType] = useState<"deposit" | "withdraw">(
    initial?.type ?? defaultType,
  );
  const [name, setName] = useState(initial?.name ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [accountName, setAccountName] = useState(initial?.accountName ?? "");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [existingLogoUrl, setExistingLogoUrl] = useState<string | null>(
    resolveMediaUrl(initial?.logoUrl) ?? null,
  );
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [clearLogo, setClearLogo] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formBusy = Boolean(busy || uploading);
  const previewSrc =
    logoPreview || (!clearLogo ? existingLogoUrl : null);

  function onLogoPick(file: File | null) {
    if (logoPreview?.startsWith("blob:")) URL.revokeObjectURL(logoPreview);
    setLogoFile(file);
    setLogoPreview(file ? URL.createObjectURL(file) : null);
    if (file) {
      setClearLogo(false);
    }
  }

  function onRemoveLogo() {
    onLogoPick(null);
    setExistingLogoUrl(null);
    setClearLogo(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError("Method name must be at least 2 characters.");
      return;
    }
    if (type === "deposit") {
      const digits = phone.replace(/\D/g, "");
      if (digits.length < 6) {
        setError("Deposit methods need a receive phone number.");
        return;
      }
    }

    try {
      let logoUrl: string | null | undefined;
      if (logoFile) {
        if (!accessToken) {
          setError("Session expired. Please sign in again.");
          return;
        }
        setUploading(true);
        try {
          logoUrl = await uploadMethodLogo(logoFile, accessToken);
        } finally {
          setUploading(false);
        }
      } else if (clearLogo) {
        logoUrl = null;
      } else if (isEdit) {
        logoUrl = undefined; // keep existing
      }

      await onSubmit({
        type,
        name: trimmed,
        phone: type === "deposit" ? phone.trim() || undefined : undefined,
        accountName:
          type === "deposit" ? accountName.trim() || undefined : undefined,
        logoUrl,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : extractError(err, isEdit),
      );
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="method-form-title"
        className="w-full max-w-md rounded-xl border border-[#d4af37]/45 bg-[#0c0c0c] p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              id="method-form-title"
              className="font-[family-name:var(--font-cinzel)] text-lg tracking-[0.12em] text-[#e8c547]"
            >
              {isEdit ? "EDIT METHOD" : "CREATE METHOD"}
            </h3>
            <p className="mt-1 text-sm text-[#9a9280]">
              {isEdit
                ? "Update name, phone, account or logo"
                : "Shown to your players for deposit / withdraw"}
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
          <div>
            <span className="mb-1 block text-[0.7rem] font-semibold tracking-[0.12em] text-[#d4af37]">
              TYPE
            </span>
            <div className="flex gap-2">
              {(["deposit", "withdraw"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => !isEdit && setType(t)}
                  disabled={isEdit}
                  className={`flex-1 rounded-md border px-3 py-2 text-sm font-semibold capitalize disabled:opacity-70 ${
                    type === t
                      ? "border-[#d4af37]/55 bg-[rgba(120,90,20,0.35)] text-[#e8c547]"
                      : "border-[#3a3220] text-[#c5bba3]"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-[0.7rem] font-semibold tracking-[0.12em] text-[#d4af37]">
              METHOD NAME
            </span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. KBZPay"
              className="w-full rounded-md border border-[#3a3220] bg-[#101010] px-3 py-2.5 text-sm text-[#f5efe0] placeholder:text-[#6b6560]"
              disabled={formBusy}
              autoComplete="off"
            />
          </label>

          {type === "deposit" ? (
            <>
              <label className="block">
                <span className="mb-1 block text-[0.7rem] font-semibold tracking-[0.12em] text-[#d4af37]">
                  RECEIVE PHONE
                </span>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="09…"
                  className="w-full rounded-md border border-[#3a3220] bg-[#101010] px-3 py-2.5 text-sm text-[#f5efe0] placeholder:text-[#6b6560]"
                  disabled={formBusy}
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-[0.7rem] font-semibold tracking-[0.12em] text-[#d4af37]">
                  ACCOUNT NAME (OPTIONAL)
                </span>
                <input
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-md border border-[#3a3220] bg-[#101010] px-3 py-2.5 text-sm text-[#f5efe0] placeholder:text-[#6b6560]"
                  disabled={formBusy}
                />
              </label>
            </>
          ) : null}

          <div>
            <span className="mb-1 block text-[0.7rem] font-semibold tracking-[0.12em] text-[#d4af37]">
              LOGO (OPTIONAL)
            </span>
            <div className="flex items-center gap-3">
              <MethodLogo logoUrl={previewSrc} name={name} size={44} />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={(e) => {
                  onLogoPick(e.target.files?.[0] ?? null);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                disabled={formBusy}
                onClick={() => fileInputRef.current?.click()}
                className="rounded-md border border-[#d4af37]/55 px-3 py-2 text-xs font-semibold text-[#e8c547] disabled:opacity-60"
              >
                {logoFile || existingLogoUrl ? "CHANGE IMAGE" : "UPLOAD IMAGE"}
              </button>
              {logoFile || existingLogoUrl ? (
                <button
                  type="button"
                  disabled={formBusy}
                  onClick={onRemoveLogo}
                  className="text-xs font-semibold text-[#ff8f8f] disabled:opacity-60"
                >
                  Remove
                </button>
              ) : null}
            </div>
            <p className="mt-1.5 text-[0.7rem] text-[#9a9280]">
              No image? Players see the method&apos;s starting letters instead.
            </p>
          </div>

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
              disabled={formBusy}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={formBusy}
              className="flex-1 rounded-md bg-[linear-gradient(180deg,#e0c56a_0%,#d4af37_55%,#b8922a_100%)] px-3 py-2.5 text-sm font-extrabold tracking-[0.1em] text-[#1a1205] disabled:opacity-60"
            >
              {uploading
                ? "UPLOADING…"
                : busy
                  ? "SAVING…"
                  : isEdit
                    ? "SAVE CHANGES"
                    : "CREATE"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function extractError(err: unknown, isEdit: boolean): string {
  if (err && typeof err === "object" && "data" in err) {
    const data = (err as { data?: { message?: unknown } }).data;
    const message = data?.message;
    if (Array.isArray(message)) return message.join(", ");
    if (typeof message === "string" && message.trim()) return message;
  }
  return isEdit ? "Could not save method." : "Could not create method.";
}
