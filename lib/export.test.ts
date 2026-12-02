import { describe, expect, it } from "vitest";
import { assembleBrandKit } from "./brand";
import { canExport, canImport, EXPORT_FORMATS, needsWatermark } from "./credits";
import {
  buildTextExport,
  importBrandFromJson,
  SCHEMA_VERSION,
  slugify,
  toCanvaList,
  toCssVariables,
  toJSON,
  toPromptPack,
  toTailwindTokens,
} from "./export";
import { FIXTURES } from "./fixtures";
import { BrandConceptLightSet, BrandKitAIStrict, PALETTE_ROLES, WizardAnswers } from "./schemas";
import type { Plan, StoredBrand } from "./store";

const answers = WizardAnswers.parse(FIXTURES.wizard);
const concept = BrandConceptLightSet.parse(FIXTURES.concepts).concepts[0];
const kit = assembleBrandKit(BrandKitAIStrict.parse(FIXTURES.expand), concept, null);
const edited = { ...kit, verbal: { ...kit.verbal, taglines: ["Tagline baru", ...kit.verbal.taglines.slice(1)] } };

const brand: StoredBrand = {
  id: "abc12345",
  name: "Kopi Senja",
  createdAt: "2026-11-30T01:00:00.000Z",
  updatedAt: "2026-11-30T02:00:00.000Z",
  answers,
  concept,
  kit: edited,
  source: "mock",
  versions: [
    { id: "v1", savedAt: "2026-11-30T01:00:00.000Z", label: "Versi awal", kit },
    { id: "v2", savedAt: "2026-11-30T02:00:00.000Z", label: "Tagline baru", kit: edited },
  ],
};

describe("ekspor JSON + impor (round-trip)", () => {
  it("impor hasil ekspor memulihkan brand persis sama, termasuk versi", () => {
    const res = importBrandFromJson(toJSON(brand));
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.brand).toEqual(brand);
  });

  it("berkas membawa app, schemaVersion, dan exportedAt", () => {
    const f = JSON.parse(toJSON(brand, "2026-12-01T00:00:00.000Z"));
    expect(f).toMatchObject({ app: "igen", schemaVersion: SCHEMA_VERSION, exportedAt: "2026-12-01T00:00:00.000Z" });
  });

  it("kompatibel mundur dengan berkas JSON ekspor lama (app: 'rupa')", () => {
    const f = JSON.parse(toJSON(brand));
    const legacy = importBrandFromJson(JSON.stringify({ ...f, app: "rupa" }));
    expect(legacy.ok).toBe(true);
    if (legacy.ok) expect(legacy.brand).toEqual(brand);
  });

  it("round-trip dua kali tetap stabil", () => {
    const first = importBrandFromJson(toJSON(brand));
    if (!first.ok) throw new Error(first.error);
    const second = importBrandFromJson(toJSON(first.brand));
    expect(second).toEqual(first);
  });

  it("menolak teks yang bukan JSON", () => {
    expect(importBrandFromJson("halo bukan json").ok).toBe(false);
  });

  it("menolak JSON yang bukan ekspor IGEN", () => {
    expect(importBrandFromJson(JSON.stringify({ foo: 1 })).ok).toBe(false);
    expect(importBrandFromJson("null").ok).toBe(false);
  });

  it("menolak schemaVersion yang tidak dikenal (lebih baru / lebih lama)", () => {
    const f = JSON.parse(toJSON(brand));
    const newer = importBrandFromJson(JSON.stringify({ ...f, schemaVersion: SCHEMA_VERSION + 1 }));
    expect(newer.ok).toBe(false);
    if (!newer.ok) expect(newer.error).toMatch(/lebih baru/);
    expect(importBrandFromJson(JSON.stringify({ ...f, schemaVersion: 0 })).ok).toBe(false);
  });

  it("menolak hex warna yang rusak dan kit yang hilang, tanpa melempar error", () => {
    const f = JSON.parse(toJSON(brand));
    f.brand.kit.visual.palette.primary = "merah";
    expect(importBrandFromJson(JSON.stringify(f)).ok).toBe(false);
    const g = JSON.parse(toJSON(brand));
    delete g.brand.kit;
    const r = importBrandFromJson(JSON.stringify(g));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("kit");
  });

  it("menolak font di luar daftar kurasi", () => {
    const f = JSON.parse(toJSON(brand));
    f.brand.kit.visual.headingFont = "Comic Sans";
    expect(importBrandFromJson(JSON.stringify(f)).ok).toBe(false);
  });

  it("riwayat versi kosong diberi 'Versi awal' dari kit sekarang", () => {
    const r = importBrandFromJson(toJSON({ ...brand, versions: [] }));
    expect(r.ok && r.brand.versions.map((v) => v.label)).toEqual(["Versi awal"]);
  });
});

describe("Prompt Pack", () => {
  const md = toPromptPack(brand);
  it("diakhiri persis 'Selalu ikuti panduan ini.'", () => {
    expect(md.trimEnd().endsWith("Selalu ikuti panduan ini.")).toBe(true);
  });
  it("memuat isi brand: nama, posisi, hashtag brand, warna HEX, font, kata terlarang", () => {
    expect(md).toContain("Kopi Senja");
    expect(md).toContain(edited.strategy.positioning);
    expect(md).toContain(edited.verbal.hashtags[0]);
    expect(md).toContain(edited.verbal.taglines[0]);
    for (const r of PALETTE_ROLES) expect(md).toContain(edited.visual.palette[r].toUpperCase());
    expect(md).toContain(edited.visual.headingFont);
    for (const w of edited.verbal.wordsToAvoid) expect(md).toContain(w);
    expect(md).toContain("Santai");
  });
});

describe("CSS, Tailwind, Canva", () => {
  const p = edited.visual.palette;
  it("CSS variables memuat 5 warna + 2 font", () => {
    const css = toCssVariables(brand);
    for (const r of PALETTE_ROLES) expect(css).toContain(p[r].toLowerCase());
    expect(css).toContain(":root {");
    expect(css).toContain(`--brand-font-heading: "${edited.visual.headingFont}"`);
    expect(css).toContain("--brand-neutral-dark:");
  });
  it("Tailwind 4: blok @theme dengan token warna & font", () => {
    const tw = toTailwindTokens(brand);
    expect(tw).toContain("@theme {");
    expect(tw).toContain("--color-brand-primary:");
    expect(tw).toContain("--font-brand-body:");
    for (const r of PALETTE_ROLES) expect(tw).toContain(p[r].toLowerCase());
  });
  it("Canva: HEX huruf besar + nama font", () => {
    const c = toCanvaList(brand);
    for (const r of PALETTE_ROLES) expect(c).toContain(p[r].toUpperCase());
    expect(c).toContain(edited.visual.bodyFont);
  });
  it("nama brand tidak bisa menutup komentar CSS", () => {
    const css = toCssVariables({ ...brand, name: "Evil */ body{display:none} /*" });
    expect(css).not.toContain("*/ body");
  });
});

describe("buildTextExport & slug", () => {
  it("nama berkas memakai slug brand dan ekstensi yang benar", () => {
    const names = (["prompt_pack", "json", "css", "tailwind", "canva"] as const).map(
      (f) => buildTextExport(f, brand).filename,
    );
    expect(names).toEqual([
      "kopi-senja-prompt-pack.md",
      "kopi-senja-brand-kit.json",
      "kopi-senja-brand.css",
      "kopi-senja-tailwind-theme.css",
      "kopi-senja-canva.txt",
    ]);
  });
  it("slugify aman untuk nama aneh", () => {
    expect(slugify("Warung Ibu — Çinta!!")).toBe("warung-ibu-cinta");
    expect(slugify("???")).toBe("brand");
  });
});

describe("gating paket (lib/credits.ts)", () => {
  const paid: Plan[] = ["brandkit_pro", "starter", "pro"];
  it("Gratis: hanya Ringkasan PNG, dengan watermark", () => {
    for (const f of EXPORT_FORMATS) expect(canExport("gratis", f)).toBe(f === "summary_png");
    expect(needsWatermark("gratis")).toBe(true);
  });
  it("paket berbayar: semua format, tanpa watermark", () => {
    for (const plan of paid) {
      for (const f of EXPORT_FORMATS) expect(canExport(plan, f)).toBe(true);
      expect(needsWatermark(plan)).toBe(false);
    }
  });
  it("impor selalu gratis", () => expect(canImport()).toBe(true));
});
