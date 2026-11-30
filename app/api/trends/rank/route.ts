// POST /api/trends/rank — Trend Matcher: 1 panggilan decide() (Decisions API), 1 pertanyaan `score` per tren
// (relevansi terhadap brand, 4 level) → 5 tren teratas. Peringkat disusun KODE (lib/rank.ts).
// Body: { brandKit, answers, platform, categories }. Kredit dipotong di client bersama /api/ideas ("Set ide" = 1).
import { aiResponse, readBody } from "@/lib/api-util";
import { RankRequest, type RankData } from "@/lib/content";
import { loadTrends } from "@/lib/curated";
import { decide } from "@/lib/gemini";
import { candidateTrends, rankInput, rankQuestions, rankTrends } from "@/lib/rank";

export const maxDuration = 60;

export async function POST(request: Request) {
  const body = await readBody(request, RankRequest);
  if (!body.ok) return body.response;
  const { brandKit, answers, platform, categories } = body.data;

  const all = loadTrends();
  const candidates = candidateTrends(all, platform);
  const result = await decide(rankInput(brandKit, answers, platform), rankQuestions(candidates, all, platform), {
    task: "trends-rank",
    budgetMs: 25_000,
  });
  const data: RankData = { trends: rankTrends(result.data, candidates, all, categories) };
  return aiResponse(result, data);
}
