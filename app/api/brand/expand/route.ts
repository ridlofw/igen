// POST /api/brand/expand — Rencana B: perluas 1 konsep terpilih menjadi Brand Kit lengkap (Flash-Lite).
// Body: { answers: WizardAnswers, concept: BrandConceptLight }.
// Mood, font, warna, tone, dan tagline dikunci dari konsep; palet dihitung Color Engine.
import { assembleBrandKit, normalizeBrandKitAI } from "@/lib/brand";
import { generateJson } from "@/lib/gemini";
import { EXPAND_SYSTEM, expandPrompt } from "@/lib/prompts";
import { BrandKitAI, BrandKitAIStrict, ExpandRequest } from "@/lib/schemas";

export const maxDuration = 60;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body harus JSON." }, { status: 400 });
  }
  const parsed = ExpandRequest.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Data konsep tidak valid.", issues: parsed.error.issues }, { status: 400 });
  }
  const { answers, concept } = parsed.data;

  const result = await generateJson("expand", expandPrompt(answers, concept), BrandKitAI, {
    system: EXPAND_SYSTEM,
    validate: BrandKitAIStrict,
    normalize: normalizeBrandKitAI,
    budgetMs: 50_000,
  });

  return Response.json({
    source: result.source,
    model: result.model,
    latencyMs: result.latencyMs,
    cached: result.cached,
    ...(result.fallbackReason ? { fallbackReason: result.fallbackReason } : {}),
    data: assembleBrandKit(result.data, concept, answers.baseColorHex),
  });
}
