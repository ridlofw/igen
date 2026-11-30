// POST /api/brand/concepts — 3 konsep RINGAN dari jawaban wizard (Rencana B, 1 panggilan model utama).
// Palet dihitung oleh Color Engine (lib/color.ts), bukan oleh AI.
// Brand Kit lengkap dibuat setelah user memilih: POST /api/brand/expand.
import { assembleConceptCards, normalizeLightSet } from "@/lib/brand";
import { generateJson } from "@/lib/gemini";
import { CONCEPTS_SYSTEM, conceptsPrompt } from "@/lib/prompts";
import { BrandConceptLightSet, BrandConceptLightSetAI, WizardAnswers } from "@/lib/schemas";

export const maxDuration = 60;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body harus JSON." }, { status: 400 });
  }
  const parsed = WizardAnswers.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Jawaban wizard belum lengkap atau tidak valid.", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  const answers = parsed.data;

  const result = await generateJson("concepts", conceptsPrompt(answers), BrandConceptLightSetAI, {
    system: CONCEPTS_SYSTEM,
    validate: BrandConceptLightSet,
    normalize: normalizeLightSet,
    budgetMs: 50_000,
  });

  return Response.json({
    source: result.source,
    model: result.model,
    latencyMs: result.latencyMs,
    cached: result.cached,
    ...(result.fallbackReason ? { fallbackReason: result.fallbackReason } : {}),
    data: assembleConceptCards(result.data, answers),
  });
}
