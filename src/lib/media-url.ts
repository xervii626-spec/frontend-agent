/**
 * Fix logos uploaded while PUBLIC_API_URL was missing
 * (`http://localhost:PORT/media/...` stored in DB).
 */
export function resolveMediaUrl(url?: string | null): string | null {
  if (!url) return null;
  const api = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");
  if (!api) return url;
  const m = url.match(
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/media\/.+)$/i,
  );
  if (m) return `${api}${m[3]}`;
  return url;
}
