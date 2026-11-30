// RUPA — panggilan route Studio Konten (S7) dari browser. Tidak meng-import lib/gemini (server-only).
import { postJson } from "./brand-client";
import {
  RankData,
  type CaptionRequest,
  type IdeasRequest,
  type RankRequest,
  type ScoreRequest,
} from "./content";
import { Caption, ContentIdeaList, HeadlineVariants, ScoreResult, VideoScript, type AiSource } from "./schemas";
import type { ScriptRequest } from "./video";

/** POST /api/trends/rank → 5 tren teratas (Decisions API). */
export function fetchRank(body: RankRequest, signal?: AbortSignal) {
  return postJson("/api/trends/rank", body, RankData, signal);
}

/** POST /api/ideas → 5–10 ide konten. */
export function fetchIdeas(body: IdeasRequest, signal?: AbortSignal) {
  return postJson("/api/ideas", body, ContentIdeaList, signal);
}

/** POST /api/caption (mode caption). */
export function fetchCaption(body: Omit<CaptionRequest, "mode">, signal?: AbortSignal) {
  return postJson("/api/caption", { ...body, mode: "caption" }, Caption, signal);
}

/** POST /api/caption (mode headlineVariants) — dipakai Poster Studio (S8). */
export function fetchHeadlines(body: Omit<CaptionRequest, "mode">, signal?: AbortSignal) {
  return postJson("/api/caption", { ...body, mode: "headlineVariants" }, HeadlineVariants, signal);
}

/** POST /api/score → Brand Consistency Score. */
export function fetchScore(body: ScoreRequest, signal?: AbortSignal) {
  return postJson("/api/score", body, ScoreResult, signal);
}

/** Sumber gabungan beberapa panggilan: yang terburuk menang (fallback > mock > live). */
export function worstSource(...sources: AiSource[]): AiSource {
  if (sources.includes("fallback")) return "fallback";
  if (sources.includes("mock")) return "mock";
  return "live";
}

/** POST /api/script → naskah video 15–30 detik (S9). */
export function fetchScript(body: ScriptRequest, signal?: AbortSignal) {
  return postJson("/api/script", body, VideoScript, signal);
}
