// RUPA — perakitan Brand Kit (Rencana B).
// Kode yang menghitung warna & mengunci pilihan user; AI hanya menyarankan isi.
import { buildPalette, normalizeHex } from "./color";
import {
  BrandConceptCardSet,
  BrandKit,
  type BrandConceptLight,
  type BrandConceptLightSet,
  type BrandKitAI,
  type WizardAnswers,
} from "./schemas";

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const cap = (x: unknown, n: number) => (Array.isArray(x) ? x.slice(0, n) : x);
const fixHex = (x: unknown) => {
  if (typeof x !== "string") return x;
  const h = x.trim();
  return /^[0-9a-fA-F]{6}$/.test(h) ? `#${h}` : h;
};

// ---------------------------------------------------------------------------
// Normalisasi output model SEBELUM validasi Zod.
// Batas jumlah item tidak dikirim ke grammar (memperbesar state), jadi array yang KELEBIHAN item
// dipotong di sini; array yang KURANG item tetap ditolak Zod.
// ---------------------------------------------------------------------------
export function normalizeLightSet(raw: unknown): unknown {
  if (!isObj(raw) || !Array.isArray(raw.concepts)) return raw;
  return {
    ...raw,
    concepts: raw.concepts.slice(0, 3).map((c) =>
      isObj(c) ? { ...c, toneAdjectives: cap(c.toneAdjectives, 3), baseColorHex: fixHex(c.baseColorHex) } : c,
    ),
  };
}

export function normalizeBrandKitAI(raw: unknown): unknown {
  if (!isObj(raw)) return raw;
  const s = raw.strategy;
  const v = raw.verbal;
  const vis = raw.visual;
  return {
    ...raw,
    strategy: isObj(s) ? { ...s, personas: cap(s.personas, 2) } : s,
    verbal: isObj(v) ? { ...v, taglines: cap(v.taglines, 3), toneAdjectives: cap(v.toneAdjectives, 3) } : v,
    visual: isObj(vis) ? { ...vis, baseColorHex: fixHex(vis.baseColorHex) } : vis,
  };
}

// ---------------------------------------------------------------------------
// Perakitan
// ---------------------------------------------------------------------------
/** Warna user (wizard) selalu menang atas saran AI. */
const pickBase = (aiHex: string, userHex: string | null) => normalizeHex(userHex ?? aiHex);

/** 3 konsep ringan → kartu konsep + palet dari Color Engine. */
export function assembleConceptCards(set: BrandConceptLightSet, answers: Pick<WizardAnswers, "baseColorHex">) {
  return BrandConceptCardSet.parse({
    concepts: set.concepts.map((c) => {
      const baseColorHex = pickBase(c.baseColorHex, answers.baseColorHex);
      return { ...c, baseColorHex, palette: buildPalette(baseColorHex, c.mood) };
    }),
  });
}

/**
 * Brand Kit hasil perluasan AI + konsep yang dipilih user → Brand Kit lengkap.
 * Identitas yang sudah dilihat user di kartu konsep (mood, font, warna, kata sifat tone, tagline)
 * DIKUNCI dari konsep, bukan dari output AI, supaya hasil akhir tidak "berubah sendiri".
 */
export function assembleBrandKit(ai: BrandKitAI, concept: BrandConceptLight, userBaseHex: string | null): BrandKit {
  const baseColorHex = pickBase(concept.baseColorHex, userBaseHex);
  const others = ai.verbal.taglines.filter((t) => t.trim() !== concept.tagline.trim());
  const taglines = [concept.tagline, ...others, ...ai.verbal.taglines].slice(0, 3);
  return BrandKit.parse({
    ...ai,
    mood: concept.mood,
    verbal: { ...ai.verbal, toneAdjectives: concept.toneAdjectives, taglines },
    visual: {
      ...ai.visual,
      headingFont: concept.headingFont,
      bodyFont: concept.bodyFont,
      baseColorHex,
      palette: buildPalette(baseColorHex, concept.mood),
    },
  });
}
