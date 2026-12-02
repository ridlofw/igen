// POST /api/trends/live — stretch S11: 2 langkah (gemini-2.5-flash-lite + google_search → teks; lalu Flash-Lite → JSON),
// di-cache per hari per kombinasi (platform + kategori). Mode mock atau kegagalan grounding jatuh mulus ke data kurasi.
import { aiResponse, readBody } from "@/lib/api-util";
import { todayISO } from "@/lib/content";
import { aiMode, generateJson, searchGrounded } from "@/lib/gemini";
import {
  assembleLiveTrends,
  curatedFallbackTrends,
  DailyTrendCache,
  LIVE_TRENDS_FORMAT_SYSTEM,
  liveTrendsCacheKey,
  liveTrendsFormatPrompt,
  liveTrendsSearchPrompt,
  LiveTrendsAI,
  LiveTrendsRequest,
  LiveTrendsStrict,
  normalizeLiveTrends,
  type LiveTrendsData,
} from "@/lib/trends-live";
import type { AiSource } from "@/lib/schemas";

export const maxDuration = 60;

type CachedEntry = { data: LiveTrendsData; model: string | null };
const dailyCache = new DailyTrendCache<CachedEntry>(100);

export const __testing = {
  clearCache: () => dailyCache.clear(),
};

export async function POST(request: Request) {
  const started = Date.now();
  const body = await readBody(request, LiveTrendsRequest);
  if (!body.ok) return body.response;
  const { platform, categories } = body.data;
  const today = todayISO();

  if (aiMode() !== "live") {
    return aiResponse(
      { source: "mock" as AiSource, model: null, latencyMs: 0, cached: false },
      curatedFallbackTrends(platform, categories, today),
    );
  }

  const key = liveTrendsCacheKey(platform, categories, today);
  const hit = dailyCache.get(key);
  if (hit) {
    return aiResponse(
      { source: "live" as AiSource, model: hit.model, latencyMs: Date.now() - started, cached: true },
      hit.data,
    );
  }

  // Langkah 1: gemini-2.5-flash-lite + google_search → ringkasan teks + url_citation asli
  const grounded = await searchGrounded(liveTrendsSearchPrompt(platform, categories, today), { budgetMs: 25_000 });
  if (!grounded.ok) {
    return aiResponse(
      {
        source: "fallback" as AiSource,
        model: null,
        latencyMs: Date.now() - started,
        cached: false,
        fallbackReason: grounded.reason,
      },
      curatedFallbackTrends(platform, categories, today),
    );
  }

  // Langkah 2: workhorse Flash-Lite → JSON terstruktur (sumber dikunci ke citations Langkah 1)
  const structured = await generateJson(
    "trends-live",
    liveTrendsFormatPrompt(platform, categories, grounded.text, grounded.citations),
    LiveTrendsAI,
    {
      system: LIVE_TRENDS_FORMAT_SYSTEM,
      validate: LiveTrendsStrict,
      normalize: normalizeLiveTrends,
      budgetMs: 22_000,
    },
  );

  if (structured.source !== "live") {
    return aiResponse(
      {
        source: "fallback" as AiSource,
        model: null,
        latencyMs: Date.now() - started,
        cached: false,
        fallbackReason: structured.fallbackReason ?? "Gagal menyusun JSON tren terkini",
      },
      curatedFallbackTrends(platform, categories, today),
    );
  }

  const data = assembleLiveTrends(structured.data, grounded.citations, today, grounded.grounded);
  const model = `${grounded.model} → ${structured.model ?? "workhorse"}`;
  if (data.grounded) dailyCache.set(key, { data, model });

  return aiResponse(
    {
      source: "live" as AiSource,
      model,
      latencyMs: Date.now() - started,
      cached: false,
    },
    data,
  );
}
