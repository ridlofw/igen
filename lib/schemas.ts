// RUPA — semua schema Zod (v4).
// Aturan: setiap output AI divalidasi ulang di sini. Font, mood, dan gaya foto hanya dari daftar kurasi.
// Brand Kit: 3 konsep ringan (model utama) → konsep terpilih diperluas (Flash-Lite) = Rencana B.
// Schema yang dikirim ke model (…AI) sengaja datar & semua field wajib (tanpa .optional()) supaya grammar
// structured output kecil. Batas jumlah item array divalidasi di sini, TIDAK dikirim ke model
// (lihat toModelJsonSchema di lib/gemini.ts).
import { z } from "zod";

// ---------------------------------------------------------------------------
// Daftar kurasi
// ---------------------------------------------------------------------------
export const MOOD = [
  "Hangat & Rumahan",
  "Minimalis Bersih",
  "Ceria & Colorful",
  "Elegan & Mewah",
  "Natural & Organik",
  "Bold & Streetwear",
] as const;
export type Mood = (typeof MOOD)[number];

export const HEADING_FONTS = ["Fraunces", "DM Sans", "Baloo 2", "Playfair Display", "Lora", "Bebas Neue"] as const;
export const BODY_FONTS = ["Nunito", "Inter", "Poppins", "Lato", "Work Sans", "Montserrat"] as const;
export type HeadingFont = (typeof HEADING_FONTS)[number];
export type BodyFont = (typeof BODY_FONTS)[number];

/** Pasangan font rekomendasi per mood (Bagian 6.6). Dipakai di prompt & sebagai default. */
export const MOOD_FONT_PAIRS: Record<Mood, { heading: HeadingFont; body: BodyFont }> = {
  "Hangat & Rumahan": { heading: "Fraunces", body: "Nunito" },
  "Minimalis Bersih": { heading: "DM Sans", body: "Inter" },
  "Ceria & Colorful": { heading: "Baloo 2", body: "Poppins" },
  "Elegan & Mewah": { heading: "Playfair Display", body: "Lato" },
  "Natural & Organik": { heading: "Lora", body: "Work Sans" },
  "Bold & Streetwear": { heading: "Bebas Neue", body: "Montserrat" },
};

export const PHOTO_STYLE = [
  "flat lay terang",
  "lifestyle natural",
  "close-up produk dramatis",
  "candid behind-the-scenes",
  "studio minimalis",
] as const;

/** 12 kartu sifat untuk pertanyaan wizard #4 (pilih 3). */
export const PERSONALITY_TRAITS = [
  "Ramah",
  "Hangat",
  "Lucu",
  "Santai",
  "Percaya diri",
  "Berani",
  "Elegan",
  "Tulus",
  "Kreatif",
  "Cerdas",
  "Energik",
  "Tenang",
] as const;

export const ARCHETYPES = [
  "Innocent",
  "Everyman",
  "Hero",
  "Outlaw",
  "Explorer",
  "Creator",
  "Ruler",
  "Magician",
  "Lover",
  "Caregiver",
  "Jester",
  "Sage",
] as const;

export const PRICE_RANGE = ["murah", "menengah", "premium"] as const;
export const LANGUAGE_STYLE = ["formal", "santai", "gaul", "campur_daerah"] as const;
export const PLATFORMS = ["instagram", "tiktok", "shopee", "wa_story"] as const;
export const AUDIENCE_SEGMENTS = ["mahasiswa", "ibu_rumah_tangga", "pekerja", "pelajar", "pengusaha", "umum"] as const;
export const AUDIENCE_AGES = ["<18", "18-24", "25-34", "35-44", "45+"] as const;
export const AUDIENCE_GENDER = ["perempuan", "laki-laki", "semua"] as const;
export const AUDIENCE_AREA = ["kota", "desa", "keduanya"] as const;
export const CONTENT_FORMATS = ["reels", "carousel", "single_image", "story", "tiktok_video", "live"] as const;

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Warna harus format #RRGGBB");

// ---------------------------------------------------------------------------
// Wizard (Bagian 4.1)
// ---------------------------------------------------------------------------
export const WizardAnswers = z.object({
  businessName: z.string().trim().min(1).max(80),
  mainProduct: z.string().trim().min(1).max(200),
  priceRange: z.enum(PRICE_RANGE),
  audience: z.object({
    ages: z.array(z.enum(AUDIENCE_AGES)).min(1),
    gender: z.enum(AUDIENCE_GENDER),
    area: z.enum(AUDIENCE_AREA),
    segments: z.array(z.enum(AUDIENCE_SEGMENTS)).min(1),
  }),
  personality: z.array(z.enum(PERSONALITY_TRAITS)).length(3),
  mood: z.enum(MOOD),
  /** Dari color picker atau hasil ekstrak logo (colorthief, di client). Kosong = biarkan AI menyarankan. */
  baseColorHex: hex.nullable().default(null),
  inspiration: z.string().trim().max(300).default(""),
  language: z.enum(LANGUAGE_STYLE),
  platforms: z.array(z.enum(PLATFORMS)).min(1),
  differentiator: z.string().trim().min(1).max(300),
});
export type WizardAnswers = z.infer<typeof WizardAnswers>;

// ---------------------------------------------------------------------------
// Brand Kit
// ---------------------------------------------------------------------------
export const Persona = z.object({
  name: z.string().describe("Nama panggilan persona, mis. 'Rina si mahasiswi'"),
  age: z.string().describe("Rentang usia, mis. '19-23 tahun'"),
  occupation: z.string(),
  description: z.string().describe("2-3 kalimat kebiasaan & gaya hidup"),
  needs: z.array(z.string()).describe("Kebutuhan/masalah yang diselesaikan produk"),
  channels: z.array(z.string()).describe("Tempat persona ini paling sering melihat konten"),
});

export const BrandStrategy = z.object({
  positioning: z.string().describe("Satu kalimat: untuk siapa, kategori, dan pembeda"),
  valueProposition: z.string(),
  personas: z.array(Persona).describe("1 sampai 2 persona"),
  archetype: z.enum(ARCHETYPES),
  archetypeReason: z.string(),
});

export const BrandVerbal = z.object({
  toneAdjectives: z.array(z.string()).describe("Tepat 3 kata sifat"),
  toneExplanation: z.string(),
  taglines: z.array(z.string()).describe("Tepat 3 tagline pendek"),
  wordsToUse: z.array(z.string()),
  wordsToAvoid: z.array(z.string()),
  hashtags: z.array(z.string()).describe("Diawali #; yang pertama adalah hashtag brand"),
  doExamples: z.array(z.string()).describe("Contoh kalimat yang sesuai tone"),
  dontExamples: z.array(z.string()).describe("Contoh kalimat yang tidak sesuai tone"),
});

/** Bagian visual yang boleh diisi AI (palet TIDAK; palet dihitung lib/color.ts). */
export const BrandVisualAI = z.object({
  baseColorHex: hex.describe("Saran satu warna dasar #RRGGBB; palet lengkap dihitung oleh kode"),
  headingFont: z.enum(HEADING_FONTS),
  bodyFont: z.enum(BODY_FONTS),
  photoStyle: z.enum(PHOTO_STYLE),
  graphicElements: z.array(z.string()).describe("Elemen grafis pendukung, mis. 'garis tangan', 'stiker bulat'"),
});

export const BrandRules = z.object({
  visualDo: z.array(z.string()),
  visualDont: z.array(z.string()),
});

/** Brand Kit versi AI (tanpa palet). */
export const BrandKitAI = z.object({
  mood: z.enum(MOOD),
  strategy: BrandStrategy,
  verbal: BrandVerbal,
  visual: BrandVisualAI,
  rules: BrandRules,
});
export type BrandKitAI = z.infer<typeof BrandKitAI>;

export const PALETTE_ROLES = ["primary", "secondary", "accent", "neutralDark", "neutralLight"] as const;
export type PaletteRole = (typeof PALETTE_ROLES)[number];
export const Palette = z.object({
  primary: hex,
  secondary: hex,
  accent: hex,
  neutralDark: hex,
  neutralLight: hex,
});
export type Palette = z.infer<typeof Palette>;

export const BrandVisual = BrandVisualAI.extend({ palette: Palette });

/** Brand Kit versi AI + batas jumlah item (dipakai untuk validasi ulang hasil model). */
export const BrandKitAIStrict = BrandKitAI.extend({
  strategy: BrandStrategy.extend({ personas: z.array(Persona).min(1).max(2) }),
  verbal: BrandVerbal.extend({
    toneAdjectives: z.array(z.string()).length(3),
    taglines: z.array(z.string()).length(3),
    hashtags: z.array(z.string()).min(1),
  }),
});

/** Brand Kit lengkap (yang disimpan & diedit) = versi AI + palet hasil Color Engine. */
export const BrandKit = BrandKitAIStrict.extend({ visual: BrandVisual });
export type BrandKit = z.infer<typeof BrandKit>;

// ---------------------------------------------------------------------------
// 3 konsep — RENCANA B (dipakai sejak S2, lihat PROGRESS.md):
// model utama hanya membuat 3 konsep RINGAN (1 panggilan). Setelah user memilih, hanya konsep
// terpilih diperluas jadi Brand Kit lengkap lewat Flash-Lite (/api/brand/expand).
// ---------------------------------------------------------------------------
const lightConceptShape = {
  conceptName: z.string().describe("Nama konsep 2-4 kata"),
  oneLiner: z.string().describe("Satu kalimat arah konsep"),
  mood: z.enum(MOOD),
  headingFont: z.enum(HEADING_FONTS),
  bodyFont: z.enum(BODY_FONTS),
  baseColorHex: hex.describe("Satu warna dasar #RRGGBB; palet lengkap dihitung oleh kode"),
  toneAdjectives: z.array(z.string()).describe("Tepat 3 kata sifat tone"),
  tagline: z.string().describe("Tagline pendek, maks 6 kata"),
};
/** Schema yang dikirim ke model (tanpa batas jumlah, supaya grammar kecil). */
export const BrandConceptLightSetAI = z.object({ concepts: z.array(z.object(lightConceptShape)) });

export const BrandConceptLight = z.object({
  ...lightConceptShape,
  conceptName: z.string().min(1),
  oneLiner: z.string().min(1),
  toneAdjectives: z.array(z.string().min(1)).length(3),
  tagline: z.string().min(1),
});
export type BrandConceptLight = z.infer<typeof BrandConceptLight>;
/** Validasi ulang hasil model: tepat 3 konsep. */
export const BrandConceptLightSet = z.object({ concepts: z.array(BrandConceptLight).length(3) });
export type BrandConceptLightSet = z.infer<typeof BrandConceptLightSet>;

/** Kartu konsep yang dikirim ke UI = konsep ringan + palet dari Color Engine. */
export const BrandConceptCard = BrandConceptLight.extend({ palette: Palette });
export type BrandConceptCard = z.infer<typeof BrandConceptCard>;
export const BrandConceptCardSet = z.object({ concepts: z.array(BrandConceptCard).length(3) });
export type BrandConceptCardSet = z.infer<typeof BrandConceptCardSet>;

/** Body POST /api/brand/expand. */
export const ExpandRequest = z.object({ answers: WizardAnswers, concept: BrandConceptLight });
export type ExpandRequest = z.infer<typeof ExpandRequest>;

// ---------------------------------------------------------------------------
// Refine ("Perbaiki dengan AI" di editor)
// ---------------------------------------------------------------------------
// S4: target refine per BAGIAN KECIL (bukan per grup), supaya "perbaiki tagline" hanya mengganti tagline.
// Peta target → grup + field ada di lib/refine.ts (REFINE_SECTIONS).
export const REFINE_TARGETS = [
  "positioning",
  "archetype",
  "personas",
  "tone",
  "taglines",
  "words",
  "hashtags",
  "examples",
  "color",
  "imagery",
  "rules",
] as const;
export type RefineTarget = (typeof REFINE_TARGETS)[number];
export const RefineRequest = z.object({
  brandKit: BrandKit,
  answers: WizardAnswers,
  target: z.enum(REFINE_TARGETS),
  instruction: z.string().trim().min(1).max(500),
});
export type RefineRequest = z.infer<typeof RefineRequest>;

/** Fixture refine.json berbentuk { summary, strategy, verbal, visual, rules }; schema per target memilih field-nya. */
export const RefineFixture = z.object({
  summary: z.string(),
  strategy: BrandStrategy,
  verbal: BrandVerbal,
  visual: BrandVisualAI.pick({ baseColorHex: true, photoStyle: true, graphicElements: true }),
  rules: BrandRules,
});

/** Data respons POST /api/brand/refine: hanya field bagian yang diperbaiki. */
export const RefineResponseData = z.object({
  target: z.enum(REFINE_TARGETS),
  summary: z.string(),
  values: z.record(z.string(), z.unknown()),
});
export type RefineResponseData = z.infer<typeof RefineResponseData>;

// ---------------------------------------------------------------------------
// Studio konten
// ---------------------------------------------------------------------------
export const ContentIdea = z.object({
  title: z.string(),
  hook: z.string().describe("Kalimat pembuka 3 detik pertama"),
  angle: z.string(),
  format: z.enum(CONTENT_FORMATS),
  platform: z.enum(PLATFORMS),
  trendOrMoment: z.string().describe("Tren/momen yang dipakai; string kosong jika tidak ada"),
  why: z.string().describe("Alasan singkat ide ini cocok untuk brand"),
});
export type ContentIdea = z.infer<typeof ContentIdea>;
export const ContentIdeaList = z.object({ ideas: z.array(ContentIdea) });
export const ContentIdeaListStrict = z.object({ ideas: z.array(ContentIdea).min(5).max(10) });
export type ContentIdeaList = z.infer<typeof ContentIdeaList>;

export const Caption = z.object({
  platform: z.enum(PLATFORMS),
  caption: z.string(),
  cta: z.string(),
  hashtags: z.array(z.string()),
});
export type Caption = z.infer<typeof Caption>;

export const HeadlineVariant = z.object({ headline: z.string(), subheadline: z.string(), cta: z.string() });
export const HeadlineVariants = z.object({ variants: z.array(HeadlineVariant) });
export const HeadlineVariantsStrict = z.object({ variants: z.array(HeadlineVariant).min(3).max(5) });
export type HeadlineVariants = z.infer<typeof HeadlineVariants>;

// Naskah video (S9). Saran audio HANYA dari daftar kurasi (genre + suasana + tempo): tidak ada kolom teks bebas,
// jadi judul lagu / nama artis berhak cipta tidak mungkin masuk lewat field ini. Label ada di lib/video.ts.
export const AUDIO_GENRES = [
  "akustik",
  "lofi",
  "pop_ceria",
  "elektronik_santai",
  "piano_instrumental",
  "jazz_santai",
  "gamelan_modern",
  "hiphop_beat",
  "suara_asli",
] as const;
export const AUDIO_MOODS = ["hangat", "ceria", "tenang", "semangat", "elegan", "nostalgia"] as const;
export const AUDIO_TEMPOS = ["pelan", "sedang", "cepat"] as const;

export const VideoAudio = z.object({
  genre: z.enum(AUDIO_GENRES),
  mood: z.enum(AUDIO_MOODS),
  tempo: z.enum(AUDIO_TEMPOS),
});
export type VideoAudio = z.infer<typeof VideoAudio>;

export const VideoScene = z.object({
  order: z.number().int().describe("Nomor adegan, mulai dari 1"),
  durationSec: z.number().describe("Durasi adegan dalam detik (bilangan bulat); adegan 1 maksimal 3 detik"),
  visual: z.string().describe("Shot: apa yang terlihat di layar / arahan kamera HP"),
  voiceOver: z.string().describe("Kalimat yang diucapkan di adegan ini; kosongkan jika tanpa suara"),
  onScreenText: z.string().describe("Teks singkat di layar (maks 8 kata); kosongkan jika tidak ada"),
});
export const VideoScript = z.object({
  title: z.string(),
  platform: z.enum(PLATFORMS),
  totalDurationSec: z.number().describe("Jumlah durasi semua adegan; antara 15 dan 30 detik"),
  hook: z.string().describe("Kalimat pembuka untuk detik 0-3, maks 12 kata"),
  scenes: z.array(VideoScene).describe("3 sampai 6 adegan"),
  cta: z.string().describe("Ajakan bertindak di akhir video"),
  caption: z.string().describe("Caption untuk diposting bersama video, tanpa hashtag"),
  hashtags: z.array(z.string()).describe("3-6 hashtag diawali #; yang pertama adalah hashtag brand"),
  audio: VideoAudio,
});
export type VideoScript = z.infer<typeof VideoScript>;

// ---------------------------------------------------------------------------
// Decisions API (skor) — jawaban mentah & skor akhir
// ---------------------------------------------------------------------------
/** Satu jawaban Decisions API (mengikuti docs decisions-api.md). */
export const DecisionAnswer = z.discriminatedUnion("type", [
  z.object({ type: z.literal("noul"), noul: z.number(), confidence: z.number() }),
  z.object({
    type: z.literal("choice"),
    choice: z.string(),
    probabilities: z.record(z.string(), z.number()),
    confidence: z.number(),
  }),
  z.object({
    type: z.literal("score"),
    score: z.number(),
    legend: z.record(z.string(), z.string()).optional(),
    probabilities: z.record(z.string(), z.number()),
    confidence: z.number(),
  }),
]);
export type DecisionAnswer = z.infer<typeof DecisionAnswer>;
export const DecisionAnswers = z.object({ answers: z.record(z.string(), DecisionAnswer) });
export type DecisionAnswers = z.infer<typeof DecisionAnswers>;

/** Skor akhir Brand Consistency (dihitung di kode: 70% Decisions + 30% aturan kode, Bagian 6.8). */
export const ScoreItem = z.object({
  key: z.string(),
  label: z.string(),
  kind: z.enum(["decision", "rule"]),
  score: z.number().min(0).max(100),
  confidence: z.number().min(0).max(1).nullable(),
  note: z.string(),
});
export const ScoreResult = z.object({
  total: z.number().min(0).max(100),
  decisionScore: z.number().min(0).max(100),
  ruleScore: z.number().min(0).max(100),
  /** Rata-rata confidence jawaban Decisions (0–1). */
  confidence: z.number().min(0).max(1),
  items: z.array(ScoreItem),
});
export type ScoreResult = z.infer<typeof ScoreResult>;

// ---------------------------------------------------------------------------
// Sumber hasil AI — wajib dibawa setiap respons (UI menampilkan banner "Mode contoh" jika bukan live)
// ---------------------------------------------------------------------------
export const AI_SOURCE = ["live", "mock", "fallback"] as const;
export type AiSource = (typeof AI_SOURCE)[number];
