// POST /api/score — Brand Consistency Score (Bagian 6.8): 1 panggilan decide() (4 pertanyaan: tone_match,
// persona_fit, has_clear_cta, language_style) + aturan kode (kata terlarang, panjang platform, hashtag brand)
// → skor 0–100 (70% Decisions + 30% kode) + rincian per item + confidence. Hitungan ada di lib/score.ts.
// Body: { brandKit, answers, caption }. Tidak memotong kredit di server.
import { aiResponse, readBody } from "@/lib/api-util";
import { ScoreRequest } from "@/lib/content";
import { decide } from "@/lib/gemini";
import { computeScore, scoreInput, scoreQuestions } from "@/lib/score";

export const maxDuration = 60;

export async function POST(request: Request) {
  const body = await readBody(request, ScoreRequest);
  if (!body.ok) return body.response;
  const { brandKit, answers, caption } = body.data;

  const result = await decide(scoreInput(brandKit, answers, caption), scoreQuestions(), { task: "score", budgetMs: 20_000 });
  try {
    return aiResponse(result, computeScore(result.data, brandKit, answers, caption));
  } catch {
    return Response.json({ error: "Skor tidak bisa dihitung. Coba lagi." }, { status: 502 });
  }
}
