// RUPA — "Perbaiki dengan AI" per bagian Brand Kit (S4). Kode murni: dipakai route (server) & editor (client).
// Setiap target = 1 grup Brand Kit + beberapa field. Hanya field itu yang diminta ke AI dan hanya field itu
// yang diganti di kit (dijamin KODE, bukan prompt).
import { z } from "zod";
import { normalizeBrandKitAI } from "./brand";
import { buildPalette, normalizeHex } from "./color";
import {
  ARCHETYPES,
  BrandKit,
  BrandRules,
  BrandStrategy,
  BrandVerbal,
  BrandVisualAI,
  PHOTO_STYLE,
  type RefineTarget,
} from "./schemas";

export type RefineGroup = "strategy" | "verbal" | "visual" | "rules";

export type RefineSection = {
  group: RefineGroup;
  fields: readonly string[];
  /** Nama bagian untuk UI (bahasa awam). */
  label: string;
  /** Aturan isi untuk prompt. */
  guide: string;
  /** Contoh instruksi cepat di UI. */
  suggestions: readonly string[];
};

export const REFINE_SECTIONS: Record<RefineTarget, RefineSection> = {
  positioning: {
    group: "strategy",
    fields: ["positioning", "valueProposition"],
    label: "Posisi & janji brand",
    guide: "positioning: satu kalimat (untuk siapa, kategori, dan pembeda). valueProposition: satu kalimat janji utama ke pembeli.",
    suggestions: ["Lebih singkat", "Tonjolkan bahan asli", "Lebih jelas untuk siapa"],
  },
  archetype: {
    group: "strategy",
    fields: ["archetype", "archetypeReason"],
    label: "Karakter brand",
    guide: `archetype: salah satu dari ${ARCHETYPES.join(", ")}. archetypeReason: 1 kalimat alasan dengan bahasa awam.`,
    suggestions: ["Lebih berani", "Lebih ramah keluarga", "Jelaskan lebih sederhana"],
  },
  personas: {
    group: "strategy",
    fields: ["personas"],
    label: "Persona pembeli",
    guide:
      "personas: 1 sampai 2 persona. Tiap persona: name (nama panggilan), age (rentang usia), occupation, description (2-3 kalimat kebiasaan), needs (3 kebutuhan), channels (2-3 tempat melihat konten).",
    suggestions: ["Tambah persona ibu rumah tangga", "Lebih detail kebiasaannya", "Fokus ke mahasiswa"],
  },
  tone: {
    group: "verbal",
    fields: ["toneAdjectives", "toneExplanation"],
    label: "Nada bicara",
    guide: "toneAdjectives: TEPAT 3 kata sifat. toneExplanation: 1-2 kalimat cara brand berbicara.",
    suggestions: ["Lebih santai", "Lebih sopan", "Lebih ceria"],
  },
  taglines: {
    group: "verbal",
    fields: ["taglines"],
    label: "Tagline",
    guide: "taglines: TEPAT 3 tagline pendek (maks 6 kata), berbeda satu sama lain, mudah diingat.",
    suggestions: ["Lebih lucu", "Lebih singkat", "Lebih mewah", "Pakai bahasa gaul"],
  },
  words: {
    group: "verbal",
    fields: ["wordsToUse", "wordsToAvoid"],
    label: "Kata yang dipakai & dihindari",
    guide: "wordsToUse: 5 kata/frasa yang dianjurkan. wordsToAvoid: 5 kata/frasa yang dihindari.",
    suggestions: ["Lebih kekinian", "Hindari kata kasar", "Lebih hangat"],
  },
  hashtags: {
    group: "verbal",
    fields: ["hashtags"],
    label: "Hashtag",
    guide:
      "hashtags: 5-8 hashtag, diawali #, tanpa spasi. Hashtag PERTAMA adalah hashtag brand dan TIDAK BOLEH diganti.",
    suggestions: ["Tambah hashtag lokal", "Lebih mudah dicari", "Kurangi yang terlalu umum"],
  },
  examples: {
    group: "verbal",
    fields: ["doExamples", "dontExamples"],
    label: "Contoh kalimat",
    guide: "doExamples: 3 contoh kalimat yang sesuai nada brand. dontExamples: 3 contoh kalimat yang TIDAK sesuai.",
    suggestions: ["Lebih lucu", "Untuk promo diskon", "Lebih pendek"],
  },
  color: {
    group: "visual",
    fields: ["baseColorHex"],
    label: "Warna utama",
    guide: "baseColorHex: SATU warna dasar format #RRGGBB. Palet lengkap 5 warna dihitung oleh sistem, jangan dibuat.",
    suggestions: ["Lebih mewah", "Lebih cerah", "Lebih kalem"],
  },
  imagery: {
    group: "visual",
    fields: ["photoStyle", "graphicElements"],
    label: "Gaya foto & elemen grafis",
    guide: `photoStyle: salah satu dari ${PHOTO_STYLE.join(", ")}. graphicElements: 3-4 elemen grafis pendukung.`,
    suggestions: ["Lebih modern", "Lebih natural", "Lebih ramai"],
  },
  rules: {
    group: "rules",
    fields: ["visualDo", "visualDont"],
    label: "Aturan visual",
    guide: "visualDo: 3-4 aturan visual yang dianjurkan. visualDont: 3-4 hal visual yang dilarang.",
    suggestions: ["Lebih praktis untuk foto HP", "Lebih tegas", "Tambah aturan logo"],
  },
};

// ---------------------------------------------------------------------------
// Schema per target
// ---------------------------------------------------------------------------
const GROUP_AI = { strategy: BrandStrategy, verbal: BrandVerbal, visual: BrandVisualAI, rules: BrandRules };
const GROUP_STRICT = {
  strategy: BrandKit.shape.strategy,
  verbal: BrandKit.shape.verbal,
  visual: BrandKit.shape.visual,
  rules: BrandKit.shape.rules,
};

type AnyObject = z.ZodObject<z.ZodRawShape>;
const mask = (fields: readonly string[]) => Object.fromEntries(fields.map((f) => [f, true as const]));

/**
 * Schema hasil refine untuk sebuah target: `{ summary, <grup>: { ...field target } }`.
 * Bentuk bersarang ini sengaja sama dengan fixture refine.json → mode mock cukup mem-parse fixture
 * (Zod membuang field lain), dan respons model tetap kecil.
 */
export function refineSchemas(target: RefineTarget) {
  const { group, fields } = REFINE_SECTIONS[target];
  const pick = (g: AnyObject) => g.pick(mask(fields) as never);
  return {
    /** Dikirim ke model (tanpa batas jumlah). */
    model: z.object({
      summary: z.string().describe("1 kalimat bahasa awam: apa yang diubah"),
      [group]: pick(GROUP_AI[group] as unknown as AnyObject),
    }),
    /** Validasi ulang (batas jumlah item ikut dicek). */
    strict: z.object({
      summary: z.string(),
      [group]: pick(GROUP_STRICT[group] as unknown as AnyObject),
    }),
  };
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);

/** Rapikan output model sebelum validasi: potong array kelebihan item, perbaiki hex & hashtag. */
export function normalizeRefine(raw: unknown): unknown {
  if (!isObj(raw)) return raw;
  const out = normalizeBrandKitAI(raw) as Record<string, unknown>;
  for (const k of Object.keys(out)) if (out[k] === undefined) delete out[k];
  const v = out.verbal;
  if (isObj(v) && Array.isArray(v.hashtags)) {
    out.verbal = { ...v, hashtags: v.hashtags.map((h) => (typeof h === "string" ? toHashtag(h) : h)) };
  }
  return out;
}

export function toHashtag(s: string): string {
  const t = s.replace(/[\s#]+/g, "");
  return t ? `#${t}` : "";
}

// ---------------------------------------------------------------------------
// Ambil / terapkan / kembalikan bagian
// ---------------------------------------------------------------------------
type Snapshot = Record<string, unknown>;

/** Nilai field target saat ini (untuk prompt & tombol "Urungkan"). Target warna ikut menyimpan palet. */
export function snapshotSection(kit: BrandKit, target: RefineTarget): Snapshot {
  const { group, fields } = REFINE_SECTIONS[target];
  const g = kit[group] as Record<string, unknown>;
  const snap: Snapshot = Object.fromEntries(fields.map((f) => [f, g[f]]));
  if (target === "color") snap.palette = kit.visual.palette;
  return structuredClone(snap);
}

/**
 * Terapkan hasil refine: HANYA field target yang diganti; sisanya tetap. Hasil divalidasi BrandKit (throw jika tidak valid).
 * - color: palet dihitung ulang Color Engine dari warna baru + mood.
 * - hashtags: hashtag brand (yang pertama) dipertahankan.
 */
export function applyRefine(kit: BrandKit, target: RefineTarget, values: Record<string, unknown>): BrandKit {
  const { group, fields } = REFINE_SECTIONS[target];
  const picked: Record<string, unknown> = {};
  for (const f of fields) if (f in values) picked[f] = values[f];
  if (Object.keys(picked).length !== fields.length) throw new Error("Hasil perbaikan tidak lengkap.");

  if (target === "hashtags" && Array.isArray(picked.hashtags)) {
    const brandTag = kit.verbal.hashtags[0];
    const rest = (picked.hashtags as unknown[])
      .map((h) => (typeof h === "string" ? toHashtag(h) : ""))
      .filter((h) => h && h.toLowerCase() !== brandTag?.toLowerCase());
    picked.hashtags = brandTag ? [brandTag, ...rest] : rest;
  }

  let next: BrandKit = { ...kit, [group]: { ...kit[group], ...picked } };
  if (target === "color") {
    const hex = normalizeHex(String(picked.baseColorHex));
    next = { ...next, visual: { ...next.visual, baseColorHex: hex, palette: buildPalette(hex, kit.mood) } };
  }
  return BrandKit.parse(next);
}

/** Kembalikan bagian ke snapshot (tombol "Urungkan"), tanpa menghitung ulang palet. */
export function restoreSection(kit: BrandKit, target: RefineTarget, snap: Snapshot): BrandKit {
  const { group } = REFINE_SECTIONS[target];
  const { palette, ...fields } = snap;
  const next: BrandKit = { ...kit, [group]: { ...kit[group], ...fields } };
  if (target === "color" && palette) next.visual = { ...next.visual, palette: palette as BrandKit["visual"]["palette"] };
  return BrandKit.parse(next);
}

/** Brand Kit ringkas (tanpa palet) untuk konteks prompt. */
export function kitForPrompt(kit: BrandKit) {
  const { palette: _palette, ...visual } = kit.visual;
  void _palette;
  return { ...kit, visual };
}
