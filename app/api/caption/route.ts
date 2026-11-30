// POST /api/caption — dua mode (Flash-Lite / workhorse):
//   mode "caption"           → { platform, caption, cta, hashtags }
//   mode "headlineVariants"  → { variants: [3 variasi { headline maks 6 kata, subheadline, cta }] } (dipakai Poster Studio S8)
// Body: { mode, brandKit, answers, platform, goal, idea | null, brief }. Kredit dipotong di client.
import { aiResponse, readBody } from "@/lib/api-util";
import { CaptionChecked, CaptionRequest, HeadlineVariantsChecked, normalizeCaptionFor } from "@/lib/content";
import { generateJson } from "@/lib/gemini";
import { CONTENT_SYSTEM, captionPrompt, headlinesPrompt } from "@/lib/prompts";
import { Caption, HeadlineVariants } from "@/lib/schemas";

export const maxDuration = 60;

export async function POST(request: Request) {
  const body = await readBody(request, CaptionRequest);
  if (!body.ok) return body.response;
  const { mode, brandKit, answers, platform, goal, idea, brief } = body.data;
  const input = { platform, goal, idea, brief };

  if (mode === "headlineVariants") {
    const result = await generateJson("headlines", headlinesPrompt(answers, brandKit, input), HeadlineVariants, {
      system: CONTENT_SYSTEM,
      validate: HeadlineVariantsChecked,
      budgetMs: 40_000,
    });
    return aiResponse(result, result.data);
  }

  const result = await generateJson("caption", captionPrompt(answers, brandKit, input), Caption, {
    system: CONTENT_SYSTEM,
    validate: CaptionChecked,
    normalize: normalizeCaptionFor(platform),
    budgetMs: 40_000,
  });
  // Contoh (mock/fallback) memakai platform fixture; samakan dengan pilihan pengguna supaya skor memakai aturan platform yang benar.
  return aiResponse(result, { ...result.data, platform });
}
