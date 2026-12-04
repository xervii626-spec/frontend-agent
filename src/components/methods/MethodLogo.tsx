import { resolveMediaUrl } from "@/lib/media-url";

/**
 * Payment method logo: the agent-uploaded image when present,
 * otherwise a gold badge with the method name's starting letters.
 */
export function MethodLogo({
  logoUrl,
  name,
  size = 40,
}: {
  logoUrl?: string | null;
  name?: string | null;
  size?: number;
}) {
  const src = resolveMediaUrl(logoUrl);
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name ?? "method logo"}
        style={{ width: size, height: size }}
        className="shrink-0 select-none rounded-[10px] border border-[#3a3220] bg-white object-contain shadow-sm"
      />
    );
  }

  const initials = (name ?? "?").trim().slice(0, 4).toUpperCase() || "?";

  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        backgroundColor: "#e9c766",
        color: "#2b1d08",
      }}
      className="inline-flex shrink-0 select-none items-center justify-center rounded-[10px] leading-none shadow-sm"
    >
      <span
        style={{ fontSize: Math.max(9, size * 0.3) }}
        className="font-extrabold tracking-wide"
      >
        {initials}
      </span>
    </span>
  );
}
