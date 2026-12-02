// RUPA — logika murni Poster Studio (S8). Tanpa DOM/React: dipakai komponen poster & diuji vitest.
// Prinsip (CLAUDE.md): kode menghitung (warna, kontras, ukuran), kode merender. AI hanya menyarankan teks.
import { contrastRatio, ensureContrast, readableTextOn } from "./color";
import { slugify } from "./export";
import type { BrandKit, Palette, WizardAnswers } from "./schemas";
import type { PosterSize } from "@/components/poster/PosterCanvas";

// ---------------------------------------------------------------------------
// Template & teks
// ---------------------------------------------------------------------------
export const POSTER_TEMPLATES = ["promo", "quote", "product"] as const;
export type PosterTemplate = (typeof POSTER_TEMPLATES)[number];

export const TEMPLATE_INFO: Record<PosterTemplate, { label: string; hint: string }> = {
  promo: { label: "Promo", hint: "Warna penuh, headline besar, tombol ajakan" },
  quote: { label: "Kutipan", hint: "Kalimat pendek yang berkesan" },
  product: { label: "Produk", hint: "Foto produk besar, teks di panel warna" },
};

/** Mode pilihan template di halaman: satu template untuk semua, atau "campur" (1 per template). */
export type TemplateMode = PosterTemplate | "mix";

/** Template tiap poster (indeks 0–2) menurut mode. */
export function templatesFor(mode: TemplateMode): [PosterTemplate, PosterTemplate, PosterTemplate] {
  return mode === "mix" ? ["promo", "quote", "product"] : [mode, mode, mode];
}

export type PosterText = { headline: string; subtext: string; cta: string };
export type PosterField = keyof PosterText;

/** Batas karakter yang bisa diketik pada poster. Cukup longgar, tapi menjaga tata letak tetap muat. */
export const TEXT_LIMITS: Record<PosterField, number> = { headline: 70, subtext: 120, cta: 28 };
export const HEADLINE_WORD_HINT = 6;

/** Bersihkan teks: tanpa baris baru/spasi ganda di awal; dipotong di batas karakter (pada batas kata bila bisa). */
export function cleanText(field: PosterField, raw: string, { keepTrailingSpace = false } = {}): string {
  const max = TEXT_LIMITS[field];
  let t = raw.replace(/[\r\n\t]+/g, " ").replace(/ {2,}/g, " ").replace(/^ +/, "");
  if (!keepTrailingSpace) t = t.replace(/ +$/, "");
  if (t.length > max) {
    const cut = t.slice(0, max);
    const sp = cut.lastIndexOf(" ");
    t = (sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/ +$/, "");
  }
  return t;
}

export function cleanVariant(v: { headline: string; subheadline: string; cta: string }): PosterText {
  return {
    headline: cleanText("headline", v.headline),
    subtext: cleanText("subtext", v.subheadline),
    cta: cleanText("cta", v.cta),
  };
}

/** 3 teks awal yang disusun KODE dari Brand Kit (tagline) — bukan AI. Diganti saat "Buat 3 variasi". */
export function defaultTexts(kit: BrandKit, answers: WizardAnswers): [PosterText, PosterText, PosterText] {
  const sub = cleanText("subtext", answers.differentiator || answers.mainProduct);
  const t = kit.verbal.taglines;
  const cta = ["Pesan sekarang", "Cek di bio", "Order via DM"];
  return [0, 1, 2].map((i) => ({
    headline: cleanText("headline", t[i] ?? t[0] ?? answers.businessName),
    subtext: i === 0 ? sub : cleanText("subtext", answers.mainProduct),
    cta: cta[i],
  })) as [PosterText, PosterText, PosterText];
}

export function posterFilename(brandName: string, index: number, template: PosterTemplate, size: PosterSize): string {
  return `${slugify(brandName)}-poster-${index + 1}-${template}-${size}.png`;
}

// ---------------------------------------------------------------------------
// Tata letak (piksel pada kanvas asli 1080 px). Margin samping 80 px = 7,4% (target 6–8%).
// ---------------------------------------------------------------------------
export const POSTER_W = 1080;
export const MARGIN = 80;
export const WATERMARK_H = 100;
const WATERMARK_BAND = 100;

export type PosterLayout = {
  width: number;
  height: number;
  /** Persegi isi (frame) tempat teks berada: di dalam margin & zona aman. */
  frame: { left: number; top: number; width: number; height: number };
};

/**
 * Feed: margin 80 px di semua sisi. Story: UI Instagram menutup ± 200 px atas dan ± 240 px bawah,
 * jadi teks tidak ditaruh di sana. Watermark (paket Gratis) menempati 100 px di dasar poster dan
 * SELALU di luar frame, jadi teks tidak pernah bertabrakan dengannya.
 */
export function posterLayout(size: PosterSize, watermark: boolean): PosterLayout {
  const height = size === "feed" ? 1080 : 1920;
  const top = size === "feed" ? MARGIN : 200;
  const bottom = size === "feed" ? MARGIN + (watermark ? WATERMARK_BAND : 0) : 240;
  return { width: POSTER_W, height, frame: { left: MARGIN, top, width: POSTER_W - MARGIN * 2, height: height - top - bottom } };
}

// ---------------------------------------------------------------------------
// Warna — kontras dijaga kode (WCAG AA 4,5:1 untuk semua pasangan teks/latar)
// ---------------------------------------------------------------------------
export const TEXT_MIN_CONTRAST = 4.5;

/** Warna teks paling terbaca di atas `bg`: coba warna brand dulu, lalu hitam/putih. */
export function textOn(bg: string, palette: Palette): string {
  for (const c of [palette.neutralLight, palette.neutralDark, "#ffffff", "#111111"]) {
    if (contrastRatio(c, bg) >= TEXT_MIN_CONTRAST) return c;
  }
  return readableTextOn(bg);
}

export type PosterColors = {
  bg: string;
  headline: string;
  body: string;
  /** Latar tombol CTA (warna accent) + teksnya + bingkai bila accent hampir sama dengan latar. */
  badgeBg: string;
  badgeText: string;
  badgeBorder: string | null;
  /** Panel/pill di atas foto atau latar lain. */
  panelBg: string;
  panelText: string;
};

function badge(palette: Palette, bg: string, onBg: string) {
  const badgeBg = palette.accent;
  return {
    badgeBg,
    badgeText: textOn(badgeBg, palette),
    badgeBorder: contrastRatio(badgeBg, bg) < 2 ? onBg : null,
  };
}

/** Promo: latar warna utama; Quote & Product: latar netral terang. */
export function posterColors(template: PosterTemplate, palette: Palette): PosterColors {
  if (template === "promo") {
    const bg = palette.primary;
    const text = textOn(bg, palette);
    return {
      bg,
      headline: text,
      body: text,
      ...badge(palette, bg, text),
      panelBg: palette.neutralLight,
      panelText: ensureContrast(palette.neutralDark, palette.neutralLight, TEXT_MIN_CONTRAST),
    };
  }
  const bg = palette.neutralLight;
  const headline = ensureContrast(palette.primary, bg, TEXT_MIN_CONTRAST);
  const body = ensureContrast(palette.neutralDark, bg, 7);
  return { bg, headline, body, ...badge(palette, bg, body), panelBg: bg, panelText: body };
}

// ---------------------------------------------------------------------------
// Font (lib/fonts.ts memakai next/font → tidak diimpor di sini supaya tetap bisa diuji di Node)
// ---------------------------------------------------------------------------
/** Bebas Neue hanya memiliki huruf kapital dan sempit → ditampilkan kapital, ukuran dinaikkan. */
export const isCapsFont = (fontId: string) => fontId === "Bebas Neue";

// ---------------------------------------------------------------------------
// Prompt gambar AI (disalin user ke Gemini app / Meta AI; RUPA tidak membuat gambar — kuota free 0)
// ---------------------------------------------------------------------------
export function buildImagePrompt(input: {
  name: string;
  mainProduct: string;
  kit: BrandKit;
  size: PosterSize;
  /** Topik ide/brief poster (boleh kosong). */
  topic?: string;
}): string {
  const { kit } = input;
  const p = kit.visual.palette;
  const ratio = input.size === "feed" ? "1:1 (persegi, untuk feed)" : "9:16 (vertikal, untuk story)";
  const elements = kit.visual.graphicElements.slice(0, 3).join(", ");
  const topic = input.topic?.trim();
  return [
    `Buat foto produk untuk brand "${input.name}" (${input.mainProduct}).`,
    topic ? `Tema konten: ${topic}.` : null,
    `Gaya foto: ${kit.visual.photoStyle}. Suasana: ${kit.mood}.`,
    `Palet warna brand: utama ${p.primary}, sekunder ${p.secondary}, aksen ${p.accent}, latar ${p.neutralLight}. Pakai warna-warna ini pada latar dan properti.`,
    elements ? `Elemen pendukung yang boleh muncul: ${elements}.` : null,
    `Rasio gambar ${ratio}. Produk jadi pusat perhatian, pencahayaan lembut, tajam, komposisi rapi.`,
    `Sisakan ruang kosong yang tenang (area latar polos) karena teks akan ditambahkan terpisah.`,
    `JANGAN ada teks, tulisan, logo, atau watermark di dalam gambar.`,
  ]
    .filter(Boolean)
    .join("\n");
}

// ---------------------------------------------------------------------------
// Ide dari Studio Konten (S7) → Poster Studio. Ide S7 hanya ada di state React, jadi S8 menyimpannya
// di kunci localStorage TERPISAH (bukan state Zustand → bentuk store tidak berubah).
// ---------------------------------------------------------------------------
export const LAST_IDEAS_KEY = "igen-last-ideas";
const LEGACY_IDEAS_KEY = "rupa-last-ideas";

export type SavedIdea = {
  title: string;
  hook: string;
  angle: string;
  format: string;
  trendOrMoment: string;
  platform: string;
};
export type SavedIdeas = { brandId: string; savedAt: string; goal: string; ideas: SavedIdea[] };

export function saveLastIdeas(value: SavedIdeas): void {
  try {
    localStorage.setItem(LAST_IDEAS_KEY, JSON.stringify(value));
  } catch {
    // localStorage penuh/diblokir: ide tetap bisa dipakai lewat brief manual.
  }
}

export function loadLastIdeas(brandId: string): SavedIdeas | null {
  try {
    const raw = localStorage.getItem(LAST_IDEAS_KEY) ?? localStorage.getItem(LEGACY_IDEAS_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as SavedIdeas;
    if (v?.brandId !== brandId || !Array.isArray(v.ideas) || v.ideas.length === 0) return null;
    return v;
  } catch {
    return null;
  }
}
