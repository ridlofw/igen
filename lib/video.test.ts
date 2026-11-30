// Uji naskah video (S9): validasi durasi/hook, normalisasi, linimasa, cek aturan, ekspor .md, dan route /api/script (mock).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as script } from "@/app/api/script/route";
import { assembleBrandKit } from "./brand";
import { FIXTURES } from "./fixtures";
import { toModelJsonSchema } from "./gemini";
import {
  AUDIO_GENRES,
  AUDIO_MOODS,
  AUDIO_TEMPOS,
  BrandConceptLightSet,
  BrandKitAIStrict,
  VideoScript,
  WizardAnswers,
} from "./schemas";
import {
  audioLabel,
  checkScript,
  loadLastScript,
  mdCell,
  normalizeScriptFor,
  sceneTimeline,
  scriptFilename,
  toScriptMarkdown,
  VideoScriptChecked,
} from "./video";

const answers = WizardAnswers.parse(FIXTURES.wizard);
const brandKit = assembleBrandKit(BrandKitAIStrict.parse(FIXTURES.expand), BrandConceptLightSet.parse(FIXTURES.concepts).concepts[0], null);
const fixture = VideoScript.parse(FIXTURES.script);

/** Salinan fixture dengan durasi adegan diganti (total ikut dihitung). */
function withDurations(d: number[]) {
  const scenes = d.map((durationSec, i) => ({ ...fixture.scenes[i % fixture.scenes.length], order: i + 1, durationSec }));
  return { ...fixture, scenes, totalDurationSec: d.reduce((a, b) => a + b, 0) };
}

describe("VideoScriptChecked", () => {
  it("fixture Kopi Senja lolos (15–30 dtk, hook ≤ 3 dtk)", () => {
    expect(VideoScriptChecked.safeParse(fixture).success).toBe(true);
  });
  it("menolak total < 15 dan > 30 detik; batas 15 dan 30 lolos", () => {
    expect(VideoScriptChecked.safeParse(withDurations([3, 4, 4])).success).toBe(false); // 11
    expect(VideoScriptChecked.safeParse(withDurations([3, 8, 8, 8, 4])).success).toBe(false); // 31
    expect(VideoScriptChecked.safeParse(withDurations([3, 6, 6])).success).toBe(true); // 15
    expect(VideoScriptChecked.safeParse(withDurations([3, 9, 9, 9])).success).toBe(true); // 30
  });
  it("menolak adegan 1 (hook) lebih dari 3 detik", () => {
    expect(VideoScriptChecked.safeParse(withDurations([4, 8, 8])).success).toBe(false);
  });
  it("menolak totalDurationSec yang tidak sama dengan jumlah adegan", () => {
    expect(VideoScriptChecked.safeParse({ ...fixture, totalDurationSec: 20 }).success).toBe(false);
  });
  it("menolak < 3 atau > 6 adegan, nomor tidak berurutan, hook terlalu panjang, teks layar terlalu panjang", () => {
    expect(VideoScriptChecked.safeParse({ ...fixture, scenes: fixture.scenes.slice(0, 2), totalDurationSec: 11 }).success).toBe(false);
    expect(VideoScriptChecked.safeParse(withDurations([3, 3, 3, 3, 3, 3, 3])).success).toBe(false);
    const wrongOrder = { ...fixture, scenes: fixture.scenes.map((s, i) => ({ ...s, order: i === 2 ? 9 : s.order })) };
    expect(VideoScriptChecked.safeParse(wrongOrder).success).toBe(false);
    expect(VideoScriptChecked.safeParse({ ...fixture, hook: Array(13).fill("kata").join(" ") }).success).toBe(false);
    const longText = { ...fixture, scenes: fixture.scenes.map((s, i) => (i === 1 ? { ...s, onScreenText: Array(9).fill("kata").join(" ") } : s)) };
    expect(VideoScriptChecked.safeParse(longText).success).toBe(false);
  });
});

describe("audio = pilihan kurasi (tanpa judul lagu)", () => {
  it("skema tidak punya kolom teks bebas untuk musik; hanya genre/mood/tempo enum", () => {
    expect(Object.keys(VideoScript.shape)).not.toContain("musicSuggestion");
    expect(Object.keys(VideoScript.shape.audio.shape).sort()).toEqual(["genre", "mood", "tempo"]);
  });
  it("judul lagu di kolom audio ditolak (di luar daftar enum)", () => {
    for (const field of ["genre", "mood", "tempo"] as const) {
      const bad = { ...fixture, audio: { ...fixture.audio, [field]: "Rossa - Tegar" } };
      expect(VideoScriptChecked.safeParse(bad).success).toBe(false);
    }
  });
  it("JSON schema untuk model memuat enum audio dari daftar kurasi", () => {
    const js = toModelJsonSchema(VideoScript) as { properties: { audio: { properties: Record<string, { enum: string[] }> } } };
    expect(js.properties.audio.properties.genre.enum).toEqual([...AUDIO_GENRES]);
    expect(js.properties.audio.properties.mood.enum).toEqual([...AUDIO_MOODS]);
    expect(js.properties.audio.properties.tempo.enum).toEqual([...AUDIO_TEMPOS]);
  });
  it("label audio berbahasa awam", () => {
    expect(audioLabel(fixture.audio)).toBe("Akustik (gitar / ukulele) · suasana hangat · tempo pelan");
  });
});

describe("normalizeScriptFor", () => {
  it("memaksa platform, menomori ulang adegan, membulatkan durasi, menghitung ulang total, merapikan hashtag", () => {
    const messy = {
      ...fixture,
      platform: "instagram",
      totalDurationSec: 99,
      hashtags: ["KopiSenja", "#kopisenja", " #Aren ", ""],
      scenes: fixture.scenes.map((s, i) => ({ ...s, order: 10 + i, durationSec: s.durationSec + (i === 1 ? 0.4 : 0) })),
    };
    const out = VideoScriptChecked.parse(normalizeScriptFor("tiktok")(messy));
    expect(out.platform).toBe("tiktok");
    expect(out.scenes.map((s) => s.order)).toEqual([1, 2, 3, 4, 5]);
    expect(out.totalDurationSec).toBe(30);
    expect(out.hashtags).toEqual(["#KopiSenja", "#Aren"]);
  });
  it("membuang adegan lebih dari 6", () => {
    const out = normalizeScriptFor("tiktok")(withDurations([3, 3, 3, 3, 3, 3, 3, 3])) as { scenes: unknown[]; totalDurationSec: number };
    expect(out.scenes).toHaveLength(6);
    expect(out.totalDurationSec).toBe(18);
  });
  it("tidak melempar untuk input aneh", () => {
    expect(normalizeScriptFor("tiktok")(null)).toBeNull();
    expect(() => normalizeScriptFor("tiktok")({ scenes: "x" })).not.toThrow();
  });
});

describe("sceneTimeline", () => {
  it("waktu mulai–selesai berurutan dihitung dari durasi", () => {
    expect(sceneTimeline(fixture.scenes)).toEqual([
      { start: 0, end: 3 },
      { start: 3, end: 11 },
      { start: 11, end: 18 },
      { start: 18, end: 24 },
      { start: 24, end: 30 },
    ]);
  });
});

describe("checkScript", () => {
  const find = (checks: ReturnType<typeof checkScript>, key: string) => checks.find((c) => c.key === key)!;
  it("fixture lolos semua cek", () => {
    const checks = checkScript(fixture, brandKit);
    expect(checks.map((c) => c.key)).toEqual(["duration", "hook", "voiceover_fit", "forbidden_words", "brand_hashtag"]);
    expect(checks.filter((c) => !c.ok)).toEqual([]);
  });
  it("kata terlarang brand terdeteksi di voice over", () => {
    const bad = { ...fixture, scenes: fixture.scenes.map((s, i) => (i === 2 ? { ...s, voiceOver: "Kopi termurah, wajib beli!" } : s)) };
    const c = find(checkScript(bad, brandKit), "forbidden_words");
    expect(c.ok).toBe(false);
    expect(c.note).toContain("termurah");
    expect(c.note).toContain("wajib beli");
  });
  it("voice over terlalu panjang untuk durasinya ditandai", () => {
    const long = { ...fixture, scenes: fixture.scenes.map((s, i) => (i === 0 ? { ...s, voiceOver: Array(15).fill("kata").join(" ") } : s)) };
    const c = find(checkScript(long, brandKit), "voiceover_fit");
    expect(c.ok).toBe(false);
    expect(c.note).toContain("adegan 1");
  });
  it("hashtag brand hilang ditandai", () => {
    expect(find(checkScript({ ...fixture, hashtags: ["#KopiAren"] }, brandKit), "brand_hashtag").ok).toBe(false);
  });
});

describe("toScriptMarkdown", () => {
  const md = toScriptMarkdown(fixture, { brandName: "Kopi Senja", goal: "jualan" });
  it("memuat semua adegan, hook, CTA, audio, caption, dan hashtag", () => {
    expect(md).toContain("# Naskah Video — Seduh Pagi, Antar Senja");
    expect(md).toContain("| No | Detik | Shot | Teks layar | Voice over |");
    for (const sc of fixture.scenes) {
      expect(md).toContain(sc.visual);
      expect(md).toContain(sc.voiceOver);
    }
    expect(md).toContain("| 2 | 3–11 |");
    expect(md).toContain("> Kopimu sore ini mulai diseduh");
    expect(md).toContain(fixture.cta);
    expect(md).toContain("Akustik (gitar / ukulele) · suasana hangat · tempo pelan");
    expect(md).toContain(fixture.caption);
    expect(md).toContain("#KopiSenja #KopiAren");
    expect(md).toContain("**Durasi:** 30 detik");
  });
  it("tabel tidak pecah oleh | dan baris baru", () => {
    const tricky = { ...fixture, scenes: fixture.scenes.map((s, i) => (i === 0 ? { ...s, voiceOver: "A | B\nC", visual: "satu|dua" } : s)) };
    const row = toScriptMarkdown(tricky, { brandName: "X" })
      .split("\n")
      .find((l) => l.startsWith("| 1 |"))!;
    expect(row).toContain("A \\| B C");
    expect(row).toContain("satu\\|dua");
    expect(row.match(/(?<!\\)\|/g)).toHaveLength(6); // 5 kolom → 6 pemisah yang tidak di-escape
    expect(mdCell("a|b\n\nc")).toBe("a\\|b c");
  });
  it("nama berkas aman", () => {
    expect(scriptFilename("Kopi Senja!")).toBe("kopi-senja-naskah-video.md");
  });
});

describe("loadLastScript", () => {
  it("tidak melempar tanpa localStorage (Node)", () => {
    expect(loadLastScript("abc")).toBeNull();
  });
});

describe("POST /api/script (mock)", () => {
  const call = (body: unknown) =>
    script(new Request("http://localhost/api/script", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }));
  const base = { brandKit, answers, platform: "instagram", goal: "jualan", idea: null, brief: "proses bikin kopi" };
  beforeEach(() => vi.stubEnv("AI_MODE", "mock"));
  afterEach(() => vi.unstubAllEnvs());

  it("200, source mock, naskah valid; platform mengikuti permintaan", async () => {
    const res = await call(base);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.source).toBe("mock");
    const data = VideoScriptChecked.parse(json.data);
    expect(data.platform).toBe("instagram");
    expect(data.totalDurationSec).toBeGreaterThanOrEqual(15);
    expect(data.totalDurationSec).toBeLessThanOrEqual(30);
  });
  it("body tidak valid → 400", async () => {
    expect((await call("bukan json")).status).toBe(400);
    expect((await call({ ...base, platform: "youtube" })).status).toBe(400);
    expect((await call({ ...base, goal: "viral" })).status).toBe(400);
  });
});
