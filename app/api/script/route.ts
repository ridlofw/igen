// POST /api/script — naskah video 15–30 detik (Flash-Lite / workhorse) → VideoScript.
// Body: { brandKit, answers, platform, goal, idea | null, brief }. Kredit dipotong di client (CREDIT_COST.script).
// Struktur & durasi divalidasi ketat di sini (VideoScriptChecked); aturan yang bergantung pada brand (kata terlarang,
// dll.) dihitung kode di halaman (checkScript), bukan menolak hasil — supaya mode mock/fallback tidak pernah gagal.
import { aiResponse, readBody } from "@/lib/api-util";
import { generateJson } from "@/lib/gemini";
import { CONTENT_SYSTEM, scriptPrompt } from "@/lib/prompts";
import { VideoScript } from "@/lib/schemas";
import { ScriptRequest, VideoScriptChecked, normalizeScriptFor } from "@/lib/video";

export const maxDuration = 60;

export async function POST(request: Request) {
  const body = await readBody(request, ScriptRequest);
  if (!body.ok) return body.response;
  const { brandKit, answers, platform, goal, idea, brief } = body.data;

  const result = await generateJson("script", scriptPrompt(answers, brandKit, { platform, goal, idea, brief }), VideoScript, {
    system: CONTENT_SYSTEM,
    validate: VideoScriptChecked,
    normalize: normalizeScriptFor(platform),
    budgetMs: 40_000,
  });
  // Contoh (mock/fallback) memakai platform fixture; samakan dengan pilihan pengguna.
  return aiResponse(result, { ...result.data, platform });
}
