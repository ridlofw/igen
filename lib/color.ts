// RUPA — Color Engine (Bagian 6.7). Kode murni (tanpa AI), bisa dipakai di client & server.
// - konversi hex ↔ oklch (culori)
// - harmoni hue: analogous, complementary, triadic, split-complementary
// - contrast ratio WCAG 2.1 + ensureContrast (geser lightness sampai lolos)
// - buildPalette(baseHex, mood) → 5 warna berperan
import { clampChroma, converter, formatHex, parse, wcagContrast } from "culori";
import type { Mood, Palette } from "./schemas";

export type Oklch = { l: number; c: number; h: number };

const toOklchRaw = converter("oklch");

export function hexToOklch(hex: string): Oklch {
  const color = parse(hex);
  if (!color) throw new Error(`Warna tidak valid: ${hex}`);
  const o = toOklchRaw(color);
  return { l: o.l, c: o.c ?? 0, h: Number.isFinite(o.h) ? (o.h as number) : 0 };
}

export function oklchToHex({ l, c, h }: Oklch): string {
  const clamped = clampChroma({ mode: "oklch", l: clamp01(l), c: Math.max(0, c), h: normHue(h) }, "oklch");
  return formatHex(clamped).toLowerCase();
}

export function normalizeHex(hex: string): string {
  const color = parse(hex);
  if (!color) throw new Error(`Warna tidak valid: ${hex}`);
  return formatHex(color).toLowerCase();
}

// ---------------------------------------------------------------------------
// Harmoni
// ---------------------------------------------------------------------------
export type Harmony = "analogous" | "complementary" | "triadic" | "split-complementary";

const HARMONY_OFFSETS: Record<Harmony, [number, number]> = {
  analogous: [-30, 30],
  complementary: [180, 150],
  triadic: [120, 240],
  "split-complementary": [150, 210],
};

/** Mengembalikan [base, warna2, warna3] untuk harmoni tertentu (lightness & chroma base dipertahankan). */
export function harmonies(baseHex: string, type: Harmony): [string, string, string] {
  const base = hexToOklch(baseHex);
  const [a, b] = HARMONY_OFFSETS[type];
  return [
    normalizeHex(baseHex),
    oklchToHex({ ...base, h: base.h + a }),
    oklchToHex({ ...base, h: base.h + b }),
  ];
}

// ---------------------------------------------------------------------------
// Kontras WCAG 2.1
// ---------------------------------------------------------------------------
/** Contrast ratio WCAG 2.1, 1–21. Hitam vs putih = 21. */
export function contrastRatio(a: string, b: string): number {
  return wcagContrast(a, b);
}

export type WcagLevel = "AAA" | "AA" | "AA-large" | "fail";
export function wcagLevel(ratio: number): WcagLevel {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA-large";
  return "fail";
}

/**
 * Geser lightness `fg` (hue & chroma tetap) sampai kontrasnya terhadap `bg` ≥ min.
 * Arah geser: menjauhi lightness `bg`. Jika arah itu mentok, coba arah sebaliknya.
 * Hasil akhir dicek ulang SETELAH dibulatkan ke hex. Jika tetap tidak mungkin, kembalikan hitam/putih.
 */
export function ensureContrast(fg: string, bg: string, min = 4.5): string {
  const fgHex = normalizeHex(fg);
  if (contrastRatio(fgHex, bg) >= min) return fgHex;
  const f = hexToOklch(fgHex);
  const bgL = hexToOklch(bg).l;
  const directions = bgL > 0.6 ? [-1, 1] : bgL < 0.4 ? [1, -1] : f.l >= bgL ? [1, -1] : [-1, 1];
  for (const dir of directions) {
    for (let step = 1; step <= 100; step++) {
      const l = f.l + dir * step * 0.01;
      if (l < 0 || l > 1) break;
      const candidate = oklchToHex({ ...f, l });
      if (contrastRatio(candidate, bg) >= min) return candidate;
    }
  }
  return contrastRatio("#000000", bg) >= contrastRatio("#ffffff", bg) ? "#000000" : "#ffffff";
}

/** Pilih warna teks (gelap/terang) yang paling terbaca di atas `bg`. */
export function readableTextOn(bg: string, dark = "#000000", light = "#ffffff"): string {
  return contrastRatio(dark, bg) >= contrastRatio(light, bg) ? dark : light;
}

// ---------------------------------------------------------------------------
// Palet dari mood
// ---------------------------------------------------------------------------
type MoodRecipe = {
  harmony: Harmony;
  /** Pengali chroma untuk warna turunan (secondary/accent). */
  chroma: number;
  /** Lightness target secondary & accent (oklch). */
  secondaryL: number;
  accentL: number;
  /** Chroma netral (sedikit "tint" dari hue base). */
  neutralChroma: number;
};

const MOOD_RECIPES: Record<Mood, MoodRecipe> = {
  "Hangat & Rumahan": { harmony: "analogous", chroma: 0.9, secondaryL: 0.62, accentL: 0.72, neutralChroma: 0.02 },
  "Minimalis Bersih": { harmony: "analogous", chroma: 0.45, secondaryL: 0.6, accentL: 0.7, neutralChroma: 0.008 },
  "Ceria & Colorful": { harmony: "triadic", chroma: 1.25, secondaryL: 0.7, accentL: 0.78, neutralChroma: 0.015 },
  "Elegan & Mewah": { harmony: "analogous", chroma: 0.5, secondaryL: 0.45, accentL: 0.72, neutralChroma: 0.012 },
  "Natural & Organik": { harmony: "analogous", chroma: 0.65, secondaryL: 0.58, accentL: 0.7, neutralChroma: 0.018 },
  "Bold & Streetwear": { harmony: "complementary", chroma: 1.3, secondaryL: 0.55, accentL: 0.68, neutralChroma: 0.01 },
};

export function moodHarmony(mood: Mood): Harmony {
  return MOOD_RECIPES[mood].harmony;
}

/**
 * Palet 5 warna dari 1 warna dasar + mood.
 * - primary = warna dasar apa adanya (warna logo/pilihan user tidak diubah).
 * - secondary & accent = hue dari harmoni mood, saturasi & lightness menurut mood.
 * - neutralDark / neutralLight = hue base dengan chroma sangat rendah; kontras keduanya dijamin ≥ 7 (AAA).
 */
export function buildPalette(baseHex: string, mood: Mood): Palette {
  const recipe = MOOD_RECIPES[mood];
  const primary = normalizeHex(baseHex);
  const base = hexToOklch(primary);
  // Base yang hampir abu-abu tetap dapat warna turunan yang berwarna.
  const baseC = Math.max(base.c, 0.08);
  const [, h2, h3] = harmonies(primary, recipe.harmony).map((x) => hexToOklch(x).h);
  const derivedC = Math.min(0.3, baseC * recipe.chroma);

  const secondary = oklchToHex({ l: recipe.secondaryL, c: derivedC, h: h2 });
  const accent = oklchToHex({ l: recipe.accentL, c: Math.min(0.3, derivedC * 1.1), h: h3 });
  const neutralLight = oklchToHex({ l: 0.975, c: recipe.neutralChroma, h: base.h });
  const neutralDark = ensureContrast(oklchToHex({ l: 0.22, c: recipe.neutralChroma * 2, h: base.h }), neutralLight, 7);

  return { primary, secondary, accent, neutralDark, neutralLight };
}

function clamp01(x: number) {
  return Math.min(1, Math.max(0, x));
}
function normHue(h: number) {
  return ((h % 360) + 360) % 360;
}
