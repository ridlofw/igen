// RUPA — ekspor & impor Brand Kit (S5). Kode MURNI: tanpa DOM, tanpa store, tanpa html-to-image,
// supaya bisa diuji di Node (lib/export.test.ts). Ekspor PNG memakai components/poster/exportPng.ts (S1);
// pengunduhan file dilakukan di components/brand/ExportMenu.tsx.
import { z } from "zod";
import type { ExportFormat } from "./credits";
import {
  AI_SOURCE,
  BrandConceptLight,
  BrandKit,
  PALETTE_ROLES,
  WizardAnswers,
  type PaletteRole,
} from "./schemas";
import type { StoredBrand } from "./store";
import { LANGUAGE_LABEL, PLATFORM_LABEL } from "./wizard";

export const SCHEMA_VERSION = 1;
export const EXPORT_APP = "igen";
export const LEGACY_EXPORT_APP = "rupa";

// ---------------------------------------------------------------------------
// Schema berkas JSON (envelope) — dipakai untuk validasi impor
// ---------------------------------------------------------------------------
const StoredBrandSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
  answers: WizardAnswers,
  concept: BrandConceptLight,
  kit: BrandKit,
  source: z.enum(AI_SOURCE),
  versions: z.array(z.object({ id: z.string().min(1), savedAt: z.string(), label: z.string(), kit: BrandKit })),
});

export const BrandExportFile = z.object({
  app: z.union([z.literal(EXPORT_APP), z.literal(LEGACY_EXPORT_APP)]),
  schemaVersion: z.number().int(),
  exportedAt: z.string(),
  brand: StoredBrandSchema,
});
export type BrandExportFile = z.infer<typeof BrandExportFile>;

// ---------------------------------------------------------------------------
// Label & helper
// ---------------------------------------------------------------------------
const ROLE_LABEL: Record<PaletteRole, string> = {
  primary: "Warna utama",
  secondary: "Warna kedua",
  accent: "Warna aksen",
  neutralDark: "Netral gelap (teks)",
  neutralLight: "Netral terang (latar)",
};
const ROLE_CSS: Record<PaletteRole, string> = {
  primary: "primary",
  secondary: "secondary",
  accent: "accent",
  neutralDark: "neutral-dark",
  neutralLight: "neutral-light",
};

/** Cadangan font generik untuk deretan font-family. */
const SERIF_FONTS = new Set(["Fraunces", "Playfair Display", "Lora"]);
const genericFamily = (name: string) => (SERIF_FONTS.has(name) ? "serif" : "sans-serif");
const fontStack = (name: string) => `"${name}", ${genericFamily(name)}`;
/** Untuk larik JavaScript (tailwind.config.js): semua item diberi tanda kutip. */
const fontArray = (name: string) => `"${name}", "${genericFamily(name)}"`;

/** Teks bebas (nama usaha) tidak boleh menutup komentar CSS. */
const safeComment = (s: string) => s.replace(/\*\//g, "* /").replace(/[\r\n]+/g, " ");

const bullets = (items: string[]) => (items.length ? items.map((x) => `- ${x}`).join("\n") : "- (belum diisi)");

/** Nama berkas aman: huruf kecil, angka, strip. */
export function slugify(name: string): string {
  const s = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return s || "brand";
}

// ---------------------------------------------------------------------------
// AI Prompt Pack (.md)
// ---------------------------------------------------------------------------
export function toPromptPack(brand: StoredBrand): string {
  const { kit, answers, name } = brand;
  const lang = LANGUAGE_LABEL[answers.language];
  const platforms = answers.platforms.map((p) => PLATFORM_LABEL[p]).join(", ");
  const palette = PALETTE_ROLES.map((r) => `- ${ROLE_LABEL[r]}: ${kit.visual.palette[r].toUpperCase()}`).join("\n");
  const personas = kit.strategy.personas
    .map(
      (p, i) =>
        `### Persona ${i + 1}: ${p.name} (${p.age}, ${p.occupation})\n${p.description}\n\nKebutuhan:\n${bullets(p.needs)}\n\nPaling sering melihat konten di: ${p.channels.join(", ") || "-"}`,
    )
    .join("\n\n");
  const [brandTag, ...otherTags] = kit.verbal.hashtags;

  return `# Panduan Brand: ${name}

Kamu adalah asisten pembuat konten untuk usaha "${name}". Semua tulisan, ide konten, caption, dan arahan visual yang kamu buat HARUS mengikuti panduan brand di bawah ini. Tulis dalam Bahasa Indonesia kecuali diminta lain.

## Tentang usaha
- Produk utama: ${answers.mainProduct}
- Pembeda: ${answers.differentiator}
- Platform utama: ${platforms}

## Strategi
- Posisi brand: ${kit.strategy.positioning}
- Nilai yang ditawarkan: ${kit.strategy.valueProposition}
- Kepribadian brand (archetype): ${kit.strategy.archetype}. ${kit.strategy.archetypeReason}

## Target pelanggan
${personas}

## Gaya bahasa (tone of voice)
- Kata sifat nada: ${kit.verbal.toneAdjectives.join(", ")}
- Penjelasan: ${kit.verbal.toneExplanation}
- Gaya bahasa: ${lang.label}. Contoh: ${lang.example}

### Kata yang dianjurkan
${bullets(kit.verbal.wordsToUse)}

### Kata yang dihindari
${bullets(kit.verbal.wordsToAvoid)}

### Contoh kalimat yang SESUAI
${bullets(kit.verbal.doExamples)}

### Contoh kalimat yang TIDAK sesuai
${bullets(kit.verbal.dontExamples)}

## Tagline
${bullets(kit.verbal.taglines)}

## Hashtag
- Hashtag brand (wajib dipakai di setiap caption): ${brandTag ?? "-"}
- Hashtag pendukung: ${otherTags.join(" ") || "-"}

## Identitas visual
Warna (pakai kode HEX persis, jangan diganti):
${palette}

- Font judul: ${kit.visual.headingFont}
- Font isi: ${kit.visual.bodyFont}
- Gaya foto: ${kit.visual.photoStyle}
- Elemen grafis: ${kit.visual.graphicElements.join(", ") || "-"}
- Suasana (mood): ${kit.mood}

### Aturan visual: lakukan
${bullets(kit.rules.visualDo)}

### Aturan visual: jangan
${bullets(kit.rules.visualDont)}

## Cara bekerja
- Jangan keluar dari nada dan kata-kata di atas; jangan memakai kata yang dihindari.
- Jangan mengarang fakta produk, harga, atau promo yang tidak disebut di panduan ini; tanyakan dulu jika kurang jelas.
- Saat membuat caption, akhiri dengan ajakan bertindak yang jelas dan sertakan hashtag brand.
- Saat menyarankan visual, sebut warna dengan kode HEX dan font dengan namanya.

Selalu ikuti panduan ini.`;
}

// ---------------------------------------------------------------------------
// CSS variables, Tailwind tokens, daftar Canva
// ---------------------------------------------------------------------------
export function toCssVariables(brand: StoredBrand): string {
  const { kit, name } = brand;
  const colors = PALETTE_ROLES.map((r) => `  --brand-${ROLE_CSS[r]}: ${kit.visual.palette[r].toLowerCase()};`).join("\n");
  return `/* Brand: ${safeComment(name)} — dibuat dengan IGEN */
/* Muat font dari Google Fonts: ${kit.visual.headingFont} dan ${kit.visual.bodyFont}. */
:root {
${colors}
  --brand-font-heading: ${fontStack(kit.visual.headingFont)};
  --brand-font-body: ${fontStack(kit.visual.bodyFont)};
}
`;
}

/** Tailwind CSS 4: blok @theme (dipakai sebagai bg-brand-primary, text-brand-neutral-dark, font-brand-heading, dst.). */
export function toTailwindTokens(brand: StoredBrand): string {
  const { kit, name } = brand;
  const colors = PALETTE_ROLES.map((r) => `  --color-brand-${ROLE_CSS[r]}: ${kit.visual.palette[r].toLowerCase()};`).join("\n");
  const v3Colors = PALETTE_ROLES.map((r) => `     *     "brand-${ROLE_CSS[r]}": "${kit.visual.palette[r].toLowerCase()}",`).join("\n");
  return `/* Brand: ${safeComment(name)} — dibuat dengan IGEN */
/* Tailwind CSS 4: tempel di file CSS utama, setelah @import "tailwindcss". */
/* Muat font dari Google Fonts: ${kit.visual.headingFont} dan ${kit.visual.bodyFont}. */
@theme {
${colors}
  --font-brand-heading: ${fontStack(kit.visual.headingFont)};
  --font-brand-body: ${fontStack(kit.visual.bodyFont)};
}

/* Tailwind CSS 3: pakai nilai yang sama di tailwind.config.js
 *   theme: { extend: {
 *     colors: {
${v3Colors}
 *     },
 *     fontFamily: {
 *       "brand-heading": [${fontArray(kit.visual.headingFont)}],
 *       "brand-body": [${fontArray(kit.visual.bodyFont)}],
 *     },
 *   } }
 */
`;
}

export function toCanvaList(brand: StoredBrand): string {
  const { kit, name } = brand;
  const colors = PALETTE_ROLES.map((r) => `${ROLE_LABEL[r]}: ${kit.visual.palette[r].toUpperCase()}`).join("\n");
  return `Brand Kit untuk Canva — ${name}
(dibuat dengan IGEN)

WARNA (masukkan kode HEX ini ke Brand Kit Canva)
${colors}

FONT (cari nama font ini di Canva; jika belum ada, unggah dari Google Fonts)
Judul: ${kit.visual.headingFont}
Isi: ${kit.visual.bodyFont}

CARA PAKAI
1. Buka Canva, pilih Brand Kit (atau Brand Hub).
2. Tambahkan setiap warna di atas dengan kode HEX-nya.
3. Atur font judul dan font isi sesuai daftar di atas.
`;
}

// ---------------------------------------------------------------------------
// JSON + impor
// ---------------------------------------------------------------------------
export function toJSON(brand: StoredBrand, exportedAt: string = new Date().toISOString()): string {
  const file: BrandExportFile = {
    app: EXPORT_APP,
    schemaVersion: SCHEMA_VERSION,
    exportedAt,
    brand: {
      id: brand.id,
      name: brand.name,
      createdAt: brand.createdAt,
      updatedAt: brand.updatedAt,
      answers: brand.answers,
      concept: brand.concept,
      kit: brand.kit,
      source: brand.source,
      versions: brand.versions,
    },
  };
  return JSON.stringify(file, null, 2);
}

export type ImportResult = { ok: true; brand: StoredBrand } | { ok: false; error: string };

/** Impor berkas JSON hasil ekspor IGEN (mendukung format legacy RUPA). Tidak pernah melempar error; pesan error berbahasa awam. */
export function importBrandFromJson(text: string): ImportResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "Berkas ini bukan file JSON yang valid. Pilih file .json hasil ekspor dari IGEN." };
  }
  const app = raw && typeof raw === "object" ? (raw as { app?: unknown }).app : undefined;
  if (!raw || typeof raw !== "object" || (app !== EXPORT_APP && app !== LEGACY_EXPORT_APP)) {
    return { ok: false, error: "Berkas ini bukan hasil ekspor IGEN. Pilih file .json yang diunduh dari menu Ekspor IGEN." };
  }
  const version = (raw as { schemaVersion?: unknown }).schemaVersion;
  if (version !== SCHEMA_VERSION) {
    return {
      ok: false,
      error:
        typeof version === "number" && version > SCHEMA_VERSION
          ? "Berkas ini dibuat dengan IGEN versi yang lebih baru. Perbarui aplikasi lalu coba lagi."
          : "Versi berkas ini tidak dikenali, jadi tidak bisa diimpor.",
    };
  }
  const parsed = BrandExportFile.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const where = issue ? issue.path.join(".") : "";
    return {
      ok: false,
      error: `Isi berkas tidak lengkap atau rusak${where ? ` (bagian: ${where})` : ""}. Impor dibatalkan; data kamu tidak berubah.`,
    };
  }
  const brand = parsed.data.brand;
  const versions = brand.versions.length
    ? brand.versions
    : [{ id: "awal", savedAt: brand.createdAt, label: "Versi awal", kit: brand.kit }];
  return { ok: true, brand: { ...brand, versions } };
}

// ---------------------------------------------------------------------------
// Berkas teks siap unduh
// ---------------------------------------------------------------------------
export type TextExportFormat = Extract<ExportFormat, "prompt_pack" | "json" | "css" | "tailwind" | "canva">;

export function buildTextExport(format: TextExportFormat, brand: StoredBrand): { filename: string; mime: string; content: string } {
  const slug = slugify(brand.name);
  switch (format) {
    case "prompt_pack":
      return { filename: `${slug}-prompt-pack.md`, mime: "text/markdown;charset=utf-8", content: toPromptPack(brand) };
    case "json":
      return { filename: `${slug}-brand-kit.json`, mime: "application/json;charset=utf-8", content: toJSON(brand) };
    case "css":
      return { filename: `${slug}-brand.css`, mime: "text/css;charset=utf-8", content: toCssVariables(brand) };
    case "tailwind":
      return { filename: `${slug}-tailwind-theme.css`, mime: "text/css;charset=utf-8", content: toTailwindTokens(brand) };
    case "canva":
      return { filename: `${slug}-canva.txt`, mime: "text/plain;charset=utf-8", content: toCanvaList(brand) };
  }
}
