import { describe, expect, it } from "vitest";
import { assembleBrandKit } from "./brand";
import { buildPalette } from "./color";
import { FIXTURES } from "./fixtures";
import { applyRefine, normalizeRefine, REFINE_SECTIONS, refineSchemas, restoreSection, snapshotSection } from "./refine";
import { BrandConceptLightSet, BrandKitAIStrict, REFINE_TARGETS, type BrandKit } from "./schemas";

const concept = BrandConceptLightSet.parse(FIXTURES.concepts).concepts[0];
const kit: BrandKit = assembleBrandKit(BrandKitAIStrict.parse(FIXTURES.expand), concept, null);

/** Path daun yang berbeda antara dua objek. */
function diffPaths(a: unknown, b: unknown, path = ""): string[] {
  if (JSON.stringify(a) === JSON.stringify(b)) return [];
  if (a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b)) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    return [...keys].flatMap((k) =>
      diffPaths((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], path ? `${path}.${k}` : k),
    );
  }
  return [path];
}

describe("refine per bagian", () => {
  it("setiap target: schema mock mem-parse fixture & hanya field target yang berubah", () => {
    for (const target of REFINE_TARGETS) {
      const { group, fields } = REFINE_SECTIONS[target];
      const res = refineSchemas(target).strict.parse(FIXTURES.refine) as Record<string, Record<string, unknown>>;
      expect(Object.keys(res[group]).sort()).toEqual([...fields].sort());
      const next = applyRefine(kit, target, res[group]);
      const allowed = fields.map((f) => `${group}.${f}`);
      if (target === "color") allowed.push(...Object.keys(kit.visual.palette).map((k) => `visual.palette.${k}`));
      for (const p of diffPaths(kit, next)) expect(allowed.some((a) => p === a || p.startsWith(`${a}.`))).toBe(true);
    }
  });

  it("tagline (mock): hanya verbal.taglines berubah", () => {
    const res = refineSchemas("taglines").strict.parse(FIXTURES.refine) as { verbal: Record<string, unknown> };
    const next = applyRefine(kit, "taglines", res.verbal);
    expect(diffPaths(kit, next)).toEqual(["verbal.taglines"]);
  });

  it("color: palet dihitung ulang dari warna baru + mood", () => {
    const next = applyRefine(kit, "color", { baseColorHex: "#6B3A22" });
    expect(next.visual.baseColorHex).toBe("#6b3a22");
    expect(next.visual.palette).toEqual(buildPalette("#6b3a22", kit.mood));
  });

  it("hashtags: hashtag brand dipertahankan & dirapikan", () => {
    const next = applyRefine(kit, "hashtags", { hashtags: ["#Lain", "kopi enak", "#KopiSenja"] });
    expect(next.verbal.hashtags).toEqual([kit.verbal.hashtags[0], "#Lain", "#kopienak"]);
  });

  it("menolak hasil yang melanggar BrandKit (tagline bukan 3)", () => {
    expect(() => applyRefine(kit, "taglines", { taglines: ["a", "b"] })).toThrow();
    expect(() => applyRefine(kit, "taglines", {})).toThrow();
  });

  it("strict menolak 5 tagline; normalizeRefine memotongnya jadi 3", () => {
    const raw = { summary: "x", verbal: { taglines: ["1", "2", "3", "4", "5"] } };
    expect(refineSchemas("taglines").strict.safeParse(raw).success).toBe(false);
    expect(refineSchemas("taglines").strict.safeParse(normalizeRefine(raw)).success).toBe(true);
  });

  it("restoreSection mengembalikan bagian (termasuk palet manual)", () => {
    const edited: BrandKit = { ...kit, visual: { ...kit.visual, palette: { ...kit.visual.palette, accent: "#123456" } } };
    const snap = snapshotSection(edited, "color");
    const refined = applyRefine(edited, "color", { baseColorHex: "#224488" });
    expect(restoreSection(refined, "color", snap)).toEqual(edited);
  });
});
