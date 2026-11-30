import { describe, expect, it } from "vitest";
import { assembleBrandKit } from "./brand";
import { buildPalette, contrastRatio } from "./color";
import { FIXTURES } from "./fixtures";
import {
  buildImagePrompt,
  cleanText,
  cleanVariant,
  defaultTexts,
  loadLastIdeas,
  MARGIN,
  POSTER_TEMPLATES,
  posterColors,
  posterFilename,
  posterLayout,
  TEXT_LIMITS,
  templatesFor,
} from "./poster";
import { BrandConceptLightSet, BrandKitAIStrict, MOOD, WizardAnswers, type BrandKit } from "./schemas";

const concept = BrandConceptLightSet.parse(FIXTURES.concepts).concepts[0];
const kit: BrandKit = assembleBrandKit(BrandKitAIStrict.parse(FIXTURES.expand), concept, null);
const wizard = WizardAnswers.parse(FIXTURES.wizard);

const BASES = ["#c2410c", "#0f766e", "#1d4ed8", "#7c3aed", "#be123c", "#ca8a04", "#16a34a", "#111111", "#ffffff", "#ffff00", "#ff00ff", "#808080"];

describe("posterColors — kontras dijaga kode", () => {
  for (const mood of MOOD) {
    for (const base of BASES) {
      it(`${mood} / ${base}: semua pasangan teks ≥ 4,5`, () => {
        const palette = buildPalette(base, mood);
        for (const t of POSTER_TEMPLATES) {
          const c = posterColors(t, palette);
          expect(contrastRatio(c.headline, c.bg)).toBeGreaterThanOrEqual(4.5);
          expect(contrastRatio(c.body, c.bg)).toBeGreaterThanOrEqual(4.5);
          expect(contrastRatio(c.badgeText, c.badgeBg)).toBeGreaterThanOrEqual(4.5);
          expect(contrastRatio(c.panelText, c.panelBg)).toBeGreaterThanOrEqual(4.5);
        }
      });
    }
  }

  it("CTA badge memakai warna accent; diberi bingkai bila nyaris sama dengan latar", () => {
    const palette = { ...buildPalette("#c2410c", "Hangat & Rumahan") };
    const c = posterColors("promo", { ...palette, accent: palette.primary });
    expect(c.badgeBg).toBe(palette.primary);
    expect(c.badgeBorder).not.toBeNull();
    const d = posterColors("quote", { ...palette, accent: "#00ff00", neutralLight: "#ffffff" });
    expect(d.badgeBg).toBe("#00ff00");
  });
});

describe("posterLayout", () => {
  it("feed & story: frame di dalam margin 6–8% dan zona aman story", () => {
    for (const wm of [false, true]) {
      const f = posterLayout("feed", wm);
      expect(f.frame.left / 1080).toBeGreaterThanOrEqual(0.06);
      expect(f.frame.left / 1080).toBeLessThanOrEqual(0.08);
      expect(f.frame.left + f.frame.width).toBe(1080 - MARGIN);
      // watermark (100 px) selalu di luar frame
      expect(f.frame.top + f.frame.height).toBe(1080 - MARGIN - (wm ? 100 : 0));
      const s = posterLayout("story", wm);
      expect(s.frame.top).toBeGreaterThanOrEqual(200);
      expect(s.height - (s.frame.top + s.frame.height)).toBeGreaterThanOrEqual(240);
      expect(s.height - (s.frame.top + s.frame.height)).toBeGreaterThanOrEqual(wm ? 100 : 0);
    }
  });
});

describe("teks poster", () => {
  it("cleanText: tanpa baris baru/spasi ganda, dipotong di batas kata", () => {
    expect(cleanText("headline", "  Halo\n\n dunia  ")).toBe("Halo dunia");
    const long = "kata ".repeat(40);
    const out = cleanText("headline", long);
    expect(out.length).toBeLessThanOrEqual(TEXT_LIMITS.headline);
    expect(out.endsWith("kata")).toBe(true);
    expect(cleanText("cta", "x".repeat(100))).toHaveLength(TEXT_LIMITS.cta);
    expect(cleanText("headline", "ab ", { keepTrailingSpace: true })).toBe("ab ");
  });

  it("cleanVariant memetakan subheadline → subtext", () => {
    expect(cleanVariant({ headline: "A", subheadline: "B", cta: "C" })).toEqual({ headline: "A", subtext: "B", cta: "C" });
  });

  it("defaultTexts: 3 teks dari tagline brand, tanpa AI", () => {
    const t = defaultTexts(kit, wizard);
    expect(t).toHaveLength(3);
    expect(new Set(t.map((x) => x.headline)).size).toBe(3);
    for (const x of t) expect(x.headline.length).toBeLessThanOrEqual(TEXT_LIMITS.headline);
  });

  it("templatesFor + nama berkas", () => {
    expect(templatesFor("mix")).toEqual(["promo", "quote", "product"]);
    expect(templatesFor("quote")).toEqual(["quote", "quote", "quote"]);
    expect(posterFilename("Kopi Senja!", 1, "quote", "story")).toBe("kopi-senja-poster-2-quote-story.png");
  });
});

describe("buildImagePrompt", () => {
  it("memuat gaya foto, mood, palet HEX, rasio, dan melarang teks di gambar", () => {
    const k = kit;
    const p = buildImagePrompt({ name: "Kopi Senja", mainProduct: "kopi susu", kit: k, size: "story", topic: "promo gajian" });
    expect(p).toContain(k.visual.photoStyle);
    expect(p).toContain(k.mood);
    expect(p).toContain(k.visual.palette.primary);
    expect(p).toContain("9:16");
    expect(p).toContain("promo gajian");
    expect(p).toMatch(/JANGAN ada teks/);
    expect(buildImagePrompt({ name: "X", mainProduct: "y", kit: k, size: "feed" })).toContain("1:1");
  });
});

describe("loadLastIdeas", () => {
  it("tanpa localStorage (Node) → null, tidak melempar", () => {
    expect(loadLastIdeas("abc")).toBeNull();
  });
});
