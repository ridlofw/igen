// RUPA — pembantu kecil route handler: baca body JSON + validasi Zod, dan bentuk respons AI standar.
import type { z } from "zod";
import type { AiResult } from "./gemini";

/** Baca & validasi body. Mengembalikan Response 400 (bahasa awam) bila tidak valid. */
export async function readBody<S extends z.ZodType>(
  request: Request,
  schema: S,
): Promise<{ ok: true; data: z.infer<S> } | { ok: false; response: Response }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { ok: false, response: Response.json({ error: "Body harus JSON." }, { status: 400 }) };
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      response: Response.json({ error: "Data yang dikirim tidak valid.", issues: parsed.error.issues }, { status: 400 }),
    };
  }
  return { ok: true, data: parsed.data };
}

/** Respons standar: source/model/latensi + data. `source` wajib selalu ada (aturan proyek). */
export function aiResponse<T>(
  result: Pick<AiResult<unknown>, "source" | "model" | "latencyMs" | "cached" | "fallbackReason">,
  data: T,
) {
  return Response.json({
    source: result.source,
    model: result.model,
    latencyMs: result.latencyMs,
    cached: result.cached,
    ...(result.fallbackReason ? { fallbackReason: result.fallbackReason } : {}),
    data,
  });
}
