import { resolveApiBase } from "@/store/api/baseApi";

/** Upload a payment-method logo image; returns the public URL. */
export async function uploadMethodLogo(
  file: File,
  accessToken: string,
): Promise<string> {
  const form = new FormData();
  form.append("file", file);

  const res = await fetch(`${resolveApiBase()}/agent/uploads/image`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: form,
  });

  if (!res.ok) {
    let message = `Upload failed (${res.status})`;
    try {
      const data = (await res.json()) as { message?: string | string[] };
      if (Array.isArray(data.message)) message = data.message.join(", ");
      else if (typeof data.message === "string") message = data.message;
    } catch {
      // keep default message
    }
    throw new Error(message);
  }

  const data = (await res.json()) as { publicUrl?: string };
  if (!data.publicUrl) throw new Error("Upload failed (no URL returned)");
  return data.publicUrl;
}
