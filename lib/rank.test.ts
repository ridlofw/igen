import { describe, expect, it } from "vitest";
import { RankedTrend } from "./content";
import { loadTrends } from "./curated";
import { FIXTURES } from "./fixtures";
import { candidateTrends, normalizeScore, rankInput, rankQuestions, rankTrends, RELEVANCE_LEVELS, trendKey } from "./rank";
import { assembleBrandKit } from "./brand";
import { BrandConceptLightSet, BrandKitAIStrict, DecisionAnswers, WizardAnswers } from "./schemas";

const all = loadTrends();
const answers = WizardAnswers.parse(FIXTURES.wizard);
const kit = assembleBrandKit(BrandKitAIStrict.parse(FIXTURES.expand), BrandConceptLightSet.parse(FIXTURES.concepts).concepts[0], null);
const fixture = DecisionAnswers.parse(FIXTURES["trends-rank"]);

describe("Trend Matcher", () => {
  it("rubrik relevansi punya 4 level; fixture mock memakai 4 level pula", () => {
    expect(RELEVANCE_LEVELS).toHaveLength(4);
    for (const a of Object.values(fixture.answers)) {
      expect(a.type).toBe("score");
      if (a.type === "score") {
        expect(Object.keys(a.probabilities)).toHaveLength(4);
        expect(a.score).toBeLessThanOrEqual(3);
      }
    }
  });

  it("kunci pertanyaan = t + nomor urut 2 digit di daftar penuh; 1 pertanyaan score per kandidat", () => {
    expect(trendKey(0)).toBe("t01");
    expect(trendKey(19)).toBe("t20");
    const cands = candidateTrends(all, "instagram");
    const q = rankQuestions(cands, all, "instagram");
    expect(Object.keys(q)).toHaveLength(cands.length);
    for (const [k, v] of Object.entries(q)) {
      expect(k).toMatch(/^t\d{2}$/);
      expect(v.type).toBe("score");
      if (v.type === "score") expect(v.criteria).toHaveLength(4);
      expect(v.instructions).toContain("Tren:");
    }
  });

  it("kandidat difilter platform; bila < 5 pakai semua tren", () => {
    expect(candidateTrends(all, "instagram").every((t) => t.platform.includes("instagram"))).toBe(true);
    const wa = candidateTrends(all, "wa_story"); // hanya 2 tren wa_story → semua tren
    expect(wa).toHaveLength(all.length);
  });

  it("5 teratas terurut menurun, sesuai skema, dan memuat sumber", () => {
    const cands = candidateTrends(all, "instagram");
    const top = rankTrends(fixture, cands, all, ["kuliner", "umum"]);
    expect(top).toHaveLength(5);
    for (const t of top) expect(RankedTrend.safeParse(t).success).toBe(true);
    for (let i = 1; i < top.length; i++) expect(top[i - 1].relevance).toBeGreaterThanOrEqual(top[i].relevance);
    expect(top.every((t) => t.sumber.length > 0)).toBe(true);
  });

  it("kecocokan kategori menaikkan peringkat bila skor Decisions sama", () => {
    const equal = DecisionAnswers.parse({
      answers: Object.fromEntries(
        all.map((_, i) => [trendKey(i), { type: "score", score: 2, probabilities: { "0": 0, "1": 0.1, "2": 0.8, "3": 0.1 }, confidence: 0.8 }]),
      ),
    });
    const top = rankTrends(equal, all, all, ["jasa"], 20);
    const firstNon = top.findIndex((t) => !t.cocokUntuk.includes("jasa"));
    const lastMatch = top.map((t) => t.cocokUntuk.includes("jasa")).lastIndexOf(true);
    expect(lastMatch).toBeLessThan(firstNon === -1 ? Infinity : firstNon);
  });

  it("normalizeScore dibagi indeks level tertinggi & dijepit 0..1", () => {
    expect(normalizeScore(3, 4)).toBe(1);
    expect(normalizeScore(1.5, 4)).toBeCloseTo(0.5);
    expect(normalizeScore(9, 4)).toBe(1);
    expect(normalizeScore(-1, 4)).toBe(0);
  });

  it("input Decisions memuat brand & platform terpilih", () => {
    const text = rankInput(kit, answers, "tiktok");
    expect(text).toContain("Kopi Senja");
    expect(text).toContain("TikTok");
  });
});
