import { describe, expect, it } from "vitest";
import { assembleBrandKit, assembleConceptCards, normalizeBrandKitAI, normalizeLightSet } from "./brand";
import { contrastRatio } from "./color";
import { FIXTURES } from "./fixtures";
import {
  BODY_FONTS,
  BrandConceptCardSet,
  BrandConceptLightSet,
  BrandKit,
  BrandKitAIStrict,
  Caption,
  ContentIdeaListStrict,
  DecisionAnswers,
  ExpandRequest,
  HEADING_FONTS,
  HeadlineVariantsStrict,
  MOOD,
  PHOTO_STYLE,
  REFINE_RESULT_SCHEMAS,
  VideoScript,
  WizardAnswers,
} from "./schemas";

const light = BrandConceptLightSet.parse(FIXTURES.concepts);
const kitAI = BrandKitAIStrict.parse(FIXTURES.expand);

describe("fixture kopi-senja valid terhadap schema", () => {
  it("wizard", () => expect(WizardAnswers.safeParse(FIXTURES.wizard).success).toBe(true));
  it("concepts (3 konsep ringan)", () => {
    expect(BrandConceptLightSet.safeParse(FIXTURES.concepts).error?.issues ?? []).toEqual([]);
  });
  it("expand (Brand Kit AI tanpa palet)", () => {
    expect(BrandKitAIStrict.safeParse(FIXTURES.expand).error?.issues ?? []).toEqual([]);
  });
  it("refine (semua target)", () => {
    for (const s of Object.values(REFINE_RESULT_SCHEMAS)) expect(s.safeParse(FIXTURES.refine).success).toBe(true);
  });
  it("ideas 5–10", () => expect(ContentIdeaListStrict.safeParse(FIXTURES.ideas).success).toBe(true));
  it("caption", () => expect(Caption.safeParse(FIXTURES.caption).success).toBe(true));
  it("headlines", () => expect(HeadlineVariantsStrict.safeParse(FIXTURES.headlines).success).toBe(true));
  it("script", () => expect(VideoScript.safeParse(FIXTURES.script).success).toBe(true));
  it("score & trends-rank (jawaban Decisions)", () => {
    expect(DecisionAnswers.safeParse(FIXTURES.score).success).toBe(true);
    expect(DecisionAnswers.safeParse(FIXTURES["trends-rank"]).success).toBe(true);
  });
});

describe("3 konsep fixture", () => {
  it("benar-benar berbeda arah (mood, font heading, warna)", () => {
    const uniq = (xs: string[]) => new Set(xs).size;
    expect(uniq(light.concepts.map((c) => c.mood))).toBe(3);
    expect(uniq(light.concepts.map((c) => c.headingFont))).toBe(3);
    expect(uniq(light.concepts.map((c) => c.baseColorHex))).toBe(3);
  });
  it("hanya memakai daftar kurasi", () => {
    for (const c of light.concepts) {
      expect(MOOD).toContain(c.mood);
      expect(HEADING_FONTS).toContain(c.headingFont);
      expect(BODY_FONTS).toContain(c.bodyFont);
    }
    expect(PHOTO_STYLE).toContain(kitAI.visual.photoStyle);
  });
});

describe("assembleConceptCards (konsep ringan + Color Engine)", () => {
  it("menambahkan palet dari saran AI jika user tidak punya warna", () => {
    const out = assembleConceptCards(light, { baseColorHex: null });
    expect(BrandConceptCardSet.safeParse(out).success).toBe(true);
    out.concepts.forEach((c, i) => {
      expect(c.palette.primary).toBe(light.concepts[i].baseColorHex);
      expect(contrastRatio(c.palette.neutralDark, c.palette.neutralLight)).toBeGreaterThanOrEqual(7);
    });
  });
  it("warna user selalu menang atas saran AI", () => {
    const out = assembleConceptCards(light, { baseColorHex: "#1E90FF" });
    out.concepts.forEach((c) => {
      expect(c.baseColorHex).toBe("#1e90ff");
      expect(c.palette.primary).toBe("#1e90ff");
    });
  });
});

describe("assembleBrandKit (perluasan + konsep terpilih)", () => {
  it("mengunci mood/font/warna/tone/tagline dari konsep yang dipilih, bukan dari output AI", () => {
    const picked = light.concepts[2]; // Senja Seru, sementara fixture expand = konsep 1
    const kit = assembleBrandKit(kitAI, picked, null);
    expect(BrandKit.safeParse(kit).success).toBe(true);
    expect(kit.mood).toBe(picked.mood);
    expect(kit.visual.headingFont).toBe(picked.headingFont);
    expect(kit.visual.bodyFont).toBe(picked.bodyFont);
    expect(kit.visual.palette.primary).toBe(picked.baseColorHex);
    expect(kit.verbal.toneAdjectives).toEqual(picked.toneAdjectives);
    expect(kit.verbal.taglines[0]).toBe(picked.tagline);
    expect(kit.verbal.taglines).toHaveLength(3);
  });
  it("tagline konsep tidak terduplikasi jika AI sudah menuliskannya", () => {
    const kit = assembleBrandKit(kitAI, light.concepts[0], null);
    expect(new Set(kit.verbal.taglines).size).toBe(3);
  });
  it("warna user menang", () => {
    expect(assembleBrandKit(kitAI, light.concepts[0], "#123456").visual.palette.primary).toBe("#123456");
  });
});

describe("normalisasi output model", () => {
  it("normalizeLightSet: potong konsep & kata sifat berlebih, tambah # pada hex", () => {
    const messy = structuredClone(light) as { concepts: { toneAdjectives: string[]; baseColorHex: string }[] };
    messy.concepts.push(structuredClone(messy.concepts[0]));
    messy.concepts[0].toneAdjectives.push("Keempat");
    messy.concepts[1].baseColorHex = "6b7f3a";
    expect(BrandConceptLightSet.safeParse(messy).success).toBe(false);
    const fixed = BrandConceptLightSet.parse(normalizeLightSet(messy));
    expect(fixed.concepts).toHaveLength(3);
    expect(fixed.concepts[0].toneAdjectives).toHaveLength(3);
    expect(fixed.concepts[1].baseColorHex).toBe("#6b7f3a");
  });
  it("normalizeBrandKitAI: potong tagline/persona berlebih", () => {
    const messy = structuredClone(kitAI);
    messy.verbal.taglines.push("ke-4");
    messy.strategy.personas.push(messy.strategy.personas[0]);
    expect(BrandKitAIStrict.safeParse(messy).success).toBe(false);
    expect(BrandKitAIStrict.safeParse(normalizeBrandKitAI(messy)).success).toBe(true);
  });
  it("array yang KURANG item tetap ditolak", () => {
    const short = structuredClone(kitAI);
    short.verbal.taglines = ["satu"];
    expect(BrandKitAIStrict.safeParse(normalizeBrandKitAI(short)).success).toBe(false);
  });
});

describe("validasi request", () => {
  it("ExpandRequest menerima wizard + konsep ringan", () => {
    expect(ExpandRequest.safeParse({ answers: FIXTURES.wizard, concept: light.concepts[0] }).success).toBe(true);
  });
  it("WizardAnswers menolak mood di luar kurasi & sifat ≠ 3", () => {
    expect(WizardAnswers.safeParse({ ...FIXTURES.wizard, mood: "Futuristik" }).success).toBe(false);
    expect(WizardAnswers.safeParse({ ...FIXTURES.wizard, personality: ["Ramah"] }).success).toBe(false);
  });
});
