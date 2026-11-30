// Uji 4 route S7 dalam mode mock (AI_MODE bukan "live" → fixture, tanpa memanggil API asli).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as caption } from "@/app/api/caption/route";
import { POST as ideas } from "@/app/api/ideas/route";
import { POST as score } from "@/app/api/score/route";
import { POST as rank } from "@/app/api/trends/rank/route";
import { assembleBrandKit } from "./brand";
import { HeadlineVariantsChecked, RankData, wordCount } from "./content";
import { loadMoments, loadTrends } from "./curated";
import { FIXTURES } from "./fixtures";
import { BrandConceptLightSet, BrandKitAIStrict, ContentIdeaListStrict, ScoreResult, WizardAnswers } from "./schemas";

const answers = WizardAnswers.parse(FIXTURES.wizard);
const brandKit = assembleBrandKit(BrandKitAIStrict.parse(FIXTURES.expand), BrandConceptLightSet.parse(FIXTURES.concepts).concepts[0], null);

const call = (handler: (r: Request) => Promise<Response>, body: unknown) =>
  handler(new Request("http://localhost/api", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }));
const base = { brandKit, answers, platform: "instagram" as const };

beforeEach(() => {
  vi.stubEnv("AI_MODE", "mock");
});
afterEach(() => vi.unstubAllEnvs());

describe("POST /api/trends/rank (mock)", () => {
  it("5 tren teratas + source mock", async () => {
    const res = await call(rank, { ...base, categories: ["kuliner", "umum"] });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.source).toBe("mock");
    const data = RankData.parse(json.data);
    expect(data.trends).toHaveLength(5);
    const known = new Set(loadTrends().map((t) => t.id));
    expect(data.trends.every((t) => known.has(t.id))).toBe(true);
  });
  it("body tidak valid → 400", async () => {
    expect((await call(rank, "bukan json")).status).toBe(400);
    expect((await call(rank, { ...base, categories: [] })).status).toBe(400);
  });
});

describe("POST /api/ideas (mock)", () => {
  const trendIds = loadTrends().slice(0, 5).map((t) => t.id);
  const req = { ...base, goal: "jualan", categories: ["kuliner", "umum"], trendIds, momentId: "harbolnas-2026" };
  it("ide 5–10 dan menyebut tren/momen yang ada di data kurasi", async () => {
    const json = await (await call(ideas, req)).json();
    expect(json.source).toBe("mock");
    const data = ContentIdeaListStrict.parse(json.data);
    const names = new Set([...loadTrends().map((t) => t.nama), ...loadMoments().map((m) => m.nama)]);
    const withRef = data.ideas.filter((i) => i.trendOrMoment && names.has(i.trendOrMoment));
    expect(withRef.length).toBeGreaterThanOrEqual(4);
  });
  it("id tren / momen tidak dikenal → 400 (server tidak memercayai teks dari client)", async () => {
    expect((await call(ideas, { ...req, trendIds: ["tren-palsu"] })).status).toBe(400);
    expect((await call(ideas, { ...req, momentId: "momen-palsu" })).status).toBe(400);
    expect((await call(ideas, { ...req, trendIds: Array(6).fill(trendIds[0]) })).status).toBe(400);
  });
});

describe("POST /api/caption (mock)", () => {
  const common = { ...base, goal: "interaksi", idea: null, brief: "" };
  it("mode caption: platform mengikuti pilihan pengguna", async () => {
    const json = await (await call(caption, { ...common, mode: "caption", platform: "tiktok" })).json();
    expect(json.source).toBe("mock");
    expect(json.data.platform).toBe("tiktok");
    expect(json.data.caption.length).toBeGreaterThan(10);
    expect(json.data.hashtags.every((h: string) => h.startsWith("#"))).toBe(true);
  });
  it("mode headlineVariants: 3 variasi, headline ≤ 6 kata", async () => {
    const json = await (await call(caption, { ...common, mode: "headlineVariants", brief: "promo akhir pekan" })).json();
    const data = HeadlineVariantsChecked.parse(json.data);
    expect(data.variants).toHaveLength(3);
    for (const v of data.variants) expect(wordCount(v.headline)).toBeLessThanOrEqual(6);
  });
  it("mode tidak dikenal → 400", async () => {
    expect((await call(caption, { ...common, mode: "naskah" })).status).toBe(400);
  });
});

describe("POST /api/score (mock)", () => {
  const clean = { platform: "instagram", ...(FIXTURES.caption as object) };
  it("skor + rincian; kata terlarang menurunkan skor dengan alasan", async () => {
    const a = ScoreResult.parse((await (await call(score, { brandKit, answers, caption: clean })).json()).data);
    const res = await call(score, { brandKit, answers, caption: { ...clean, caption: `${FIXTURES.caption.caption} Kopi termurah!` } });
    const json = await res.json();
    expect(json.source).toBe("mock");
    const b = ScoreResult.parse(json.data);
    expect(b.total).toBeLessThan(a.total);
    expect(b.items.find((i) => i.key === "forbidden_words")?.note).toContain("termurah");
  });
  it("caption tidak valid → 400", async () => {
    expect((await call(score, { brandKit, answers, caption: { platform: "x" } })).status).toBe(400);
  });
});
