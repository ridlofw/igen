// POST /api/brand/refine — "Perbaiki dengan AI" untuk SATU bagian Brand Kit (Flash-Lite / workhorse).
// Body: { brandKit, answers, target, instruction }.
// Respons hanya berisi field bagian itu (`values`); editor yang menggabungkannya ke kit (lib/refine.ts applyRefine).
// Kredit dipotong di client setelah hasil live/mock diterapkan (belum ada akun/DB).
import { generateJson } from "@/lib/gemini";
import { REFINE_SYSTEM, refinePrompt } from "@/lib/prompts";
import { applyRefine, normalizeRefine, REFINE_SECTIONS, refineSchemas, snapshotSection } from "@/lib/refine";
import { RefineRequest } from "@/lib/schemas";

export const maxDuration = 60;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body harus JSON." }, { status: 400 });
  }
  const parsed = RefineRequest.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Data Brand Kit tidak valid.", issues: parsed.error.issues }, { status: 400 });
  }
  const { brandKit, answers, target, instruction } = parsed.data;
  const section = REFINE_SECTIONS[target];
  const { model, strict } = refineSchemas(target);

  const result = await generateJson("refine", refinePrompt(answers, brandKit, target, instruction), model, {
    system: REFINE_SYSTEM,
    validate: strict,
    normalize: normalizeRefine,
    budgetMs: 40_000,
  });

  const groupValues = (result.data as Record<string, unknown>)[section.group] as Record<string, unknown>;
  let values: Record<string, unknown>;
  try {
    // Terapkan ke kit kiriman untuk validasi akhir (BrandKit), lalu kirim balik hanya field target.
    values = snapshotSection(applyRefine(brandKit, target, groupValues), target);
    delete values.palette; // palet dihitung ulang oleh editor dari warna baru
  } catch {
    return Response.json({ error: "Hasil AI tidak bisa dipakai. Coba lagi." }, { status: 502 });
  }

  const summary =
    result.source === "live"
      ? String((result.data as { summary: string }).summary)
      : `Contoh perubahan bagian “${section.label}” dari data Kopi Senja.`;

  return Response.json({
    source: result.source,
    model: result.model,
    latencyMs: result.latencyMs,
    cached: result.cached,
    ...(result.fallbackReason ? { fallbackReason: result.fallbackReason } : {}),
    data: { target, summary, values },
  });
}
