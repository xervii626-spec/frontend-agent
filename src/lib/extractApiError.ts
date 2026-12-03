/** Normalize RTK Query / fetch errors into a short user-facing string. */
export function extractApiError(
  err: unknown,
  fallback = "Request failed",
): string {
  if (err && typeof err === "object" && "data" in err) {
    const data = (err as { data?: { message?: unknown } }).data;
    const message = data?.message;
    if (Array.isArray(message)) return message.join(", ");
    if (typeof message === "string" && message.trim()) return message;
  }
  if (err && typeof err === "object" && "status" in err) {
    const status = (err as { status?: number | string }).status;
    if (status === 401) return "Session expired. Please log in again.";
    if (status === "FETCH_ERROR") {
      return "Cannot reach API. Is the backend running?";
    }
  }
  return fallback;
}
