// RUPA — Studio Konten (S7): tipe, skema request/respons, dan aturan KODE yang dipakai bersama
// oleh route (server) dan halaman (browser). Tanpa "server-only" supaya bisa diuji dan dipakai di client.
import { z } from "zod";
import {
  BUSINESS_CATEGORIES,
  momentsBetween,
  type BusinessCategory,
  type Moment,
} from "./curated";
import {
  BrandKit,
  Caption,
  ContentIdea,
  HeadlineVariant,
  PLATFORMS,
  ScoreResult,
  WizardAnswers,
  ContentIdeaList,
  HeadlineVariants,
} from "./schemas";

export type Platform = (typeof PLATFORMS)[number];

export const PLATFORM_LABEL: Record<Platform, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  shopee: "Shopee",
  wa_story: "WhatsApp Story",
};

// ---------------------------------------------------------------------------
// Tujuan konten
// ---------------------------------------------------------------------------
export const GOALS = ["jualan", "dikenal", "interaksi", "promo"] as const;
export type Goal = (typeof GOALS)[number];
export const GOAL_INFO: Record<Goal, { label: string; hint: string; prompt: string }> = {
  jualan: { label: "Jualan langsung", hint: "Orang langsung pesan", prompt: "mendorong orang langsung memesan produk" },
  dikenal: { label: "Dikenal lebih banyak orang", hint: "Jangkauan & pengikut baru", prompt: "membuat orang baru mengenal brand (jangkauan, bukan hard-sell)" },
  interaksi: { label: "Ramai komentar & obrolan", hint: "Interaksi dengan pembeli", prompt: "memancing komentar, simpan, dan obrolan dengan pembeli" },
  promo: { label: "Kabarkan promo / produk baru", hint: "Info penawaran", prompt: "mengabarkan promo atau produk baru dengan jelas dan jujur" },
};

/** Format konten yang masuk akal per platform (dipakai di prompt ide). */
export const PLATFORM_FORMATS: Record<Platform, readonly (typeof ContentIdea.shape.format.options)[number][]> = {
  instagram: ["reels", "carousel", "single_image", "story"],
  tiktok: ["tiktok_video", "live"],
  shopee: ["single_image", "tiktok_video", "live"],
  wa_story: ["story", "single_image"],
};
export const FORMAT_LABEL: Record<(typeof ContentIdea.shape.format.options)[number], string> = {
  reels: "Reels",
  carousel: "Carousel",
  single_image: "Satu gambar",
  story: "Story",
  tiktok_video: "Video pendek",
  live: "LIVE",
};

// ---------------------------------------------------------------------------
// Panjang caption per platform (HEURISTIK RUPA, bukan aturan platform) — dipakai prompt DAN skor aturan
// ---------------------------------------------------------------------------
export const CAPTION_LENGTH: Record<Platform, { min: number; max: number; hint: string }> = {
  instagram: { min: 100, max: 600, hint: "100–600 karakter (pembuka kuat, isi singkat, CTA)" },
  tiktok: { min: 30, max: 250, hint: "30–250 karakter (pendek, hook di awal)" },
  shopee: { min: 60, max: 400, hint: "60–400 karakter (manfaat produk, ajakan beli)" },
  wa_story: { min: 15, max: 160, hint: "15–160 karakter (sangat singkat)" },
};

// ---------------------------------------------------------------------------
// Jenis usaha → kategori data kurasi (S6). Wizard tidak punya pertanyaan kategori, jadi dideteksi dari teks produk.
// ---------------------------------------------------------------------------
export const CATEGORY_LABEL: Record<BusinessCategory, string> = {
  kuliner: "Makanan & minuman",
  fashion: "Fashion",
  kecantikan: "Kecantikan & perawatan",
  kerajinan: "Kerajinan & dekorasi",
  jasa: "Jasa",
  hampers_hadiah: "Hampers & hadiah",
  anak_keluarga: "Anak & keluarga",
  umum: "Umum",
};

const CATEGORY_KEYWORDS: Record<Exclude<BusinessCategory, "umum">, string[]> = {
  kuliner: [
    "kopi", "teh", "susu", "makan", "minum", "kue", "roti", "kukis", "snack", "camilan", "keripik", "sambal", "katering",
    "jajan", "dessert", "boba", "bakso", "mie", "nasi", "coklat", "cokelat", "frozen", "masak", "resto", "kafe", "cafe",
    "jus", "madu", "manisan", "kuliner", "dimsum", "ayam", "seblak", "minuman", "makanan", "es", "sirup",
  ],
  fashion: [
    "baju", "kaos", "hijab", "jilbab", "gamis", "tas", "sepatu", "sandal", "celana", "dress", "batik", "thrift",
    "kemeja", "jaket", "aksesoris", "fashion", "pakaian", "busana", "kerudung", "mukena", "sarung", "topi",
  ],
  kecantikan: [
    "skincare", "serum", "sabun", "kosmetik", "lipstik", "parfum", "makeup", "perawatan", "bedak", "sunscreen",
    "rambut", "body", "kecantikan", "masker", "lotion", "krim", "wangi",
  ],
  kerajinan: [
    "kerajinan", "handmade", "rajut", "kriya", "keramik", "anyaman", "lilin", "tembikar", "sulam", "dekorasi",
    "craft", "kayu", "tenun", "macrame", "resin", "souvenir",
  ],
  jasa: [
    "jasa", "laundry", "bengkel", "les", "kursus", "fotografi", "desain", "service", "servis", "sewa", "salon",
    "barber", "konsultasi", "cuci", "kebersihan", "percetakan", "print", "bimbel",
  ],
  hampers_hadiah: ["hampers", "hadiah", "kado", "parsel", "bingkisan", "gift", "souvenir"],
  anak_keluarga: ["anak", "bayi", "mainan", "balita", "keluarga", "perlengkapan", "mpasi", "parenting"],
};

function tokens(text: string): string[] {
  return text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

/** Tebak kategori usaha dari teks wizard. Selalu menyertakan "umum" di akhir. */
export function inferCategories(a: Pick<WizardAnswers, "mainProduct" | "businessName" | "differentiator">): BusinessCategory[] {
  const toks = tokens(`${a.mainProduct} ${a.businessName} ${a.differentiator}`);
  const found: BusinessCategory[] = [];
  for (const [cat, kws] of Object.entries(CATEGORY_KEYWORDS) as [Exclude<BusinessCategory, "umum">, string[]][]) {
    if (kws.some((kw) => toks.some((t) => t === kw || (kw.length >= 4 && t.startsWith(kw))))) found.push(cat);
  }
  return [...found, "umum"];
}

export function sharesCategory(list: readonly BusinessCategory[], categories: readonly BusinessCategory[]): boolean {
  return list.some((c) => categories.includes(c));
}

// ---------------------------------------------------------------------------
// Tanggal & momen
// ---------------------------------------------------------------------------
/** Tanggal hari ini (zona waktu perangkat) sebagai YYYY-MM-DD. */
export function todayISO(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Momen yang belum lewat (masih berlangsung atau akan datang), urut tanggal. */
export function upcomingMoments(moments: Moment[], today: string): Moment[] {
  return momentsBetween(moments, today, "9999-12-31");
}

/** Momen default: yang terdekat dan cocok dengan jenis usaha; jika tidak ada yang cocok, yang terdekat saja. */
export function defaultMoment(moments: Moment[], categories: readonly BusinessCategory[], today: string): Moment | null {
  const up = upcomingMoments(moments, today);
  return up.find((m) => sharesCategory(m.kategoriCocok, categories)) ?? up[0] ?? null;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
export function formatMomentRange(m: Pick<Moment, "tanggalMulai" | "tanggalSelesai">): string {
  return m.tanggalMulai === m.tanggalSelesai
    ? formatDate(m.tanggalMulai)
    : `${formatDate(m.tanggalMulai)} – ${formatDate(m.tanggalSelesai)}`;
}

// ---------------------------------------------------------------------------
// Teks caption
// ---------------------------------------------------------------------------
export function wordCount(s: string): number {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

export function toTag(s: string): string {
  const core = s.trim().replace(/^#+/, "").replace(/\s+/g, "");
  return core ? `#${core}` : "";
}

/** Rapikan daftar hashtag: awali #, buang spasi/kosong, hapus duplikat (tanpa membedakan huruf besar-kecil). */
export function normalizeHashtags(list: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    const tag = toTag(raw);
    if (tag && !seen.has(tag.toLowerCase())) {
      seen.add(tag.toLowerCase());
      out.push(tag);
    }
  }
  return out;
}

/** Teks lengkap sebagaimana akan diposting: caption + CTA + hashtag. */
export function fullCaptionText(c: Pick<Caption, "caption" | "cta" | "hashtags">): string {
  return [c.caption.trim(), c.cta.trim(), c.hashtags.join(" ")].filter(Boolean).join("\n\n");
}

// ---------------------------------------------------------------------------
// Skema request & respons route S7
// ---------------------------------------------------------------------------
const categories = z.array(z.enum(BUSINESS_CATEGORIES)).min(1);
const baseRequest = { brandKit: BrandKit, answers: WizardAnswers, platform: z.enum(PLATFORMS) };

export const RankRequest = z.object({ ...baseRequest, categories });
export type RankRequest = z.infer<typeof RankRequest>;

export const IdeasRequest = z.object({
  ...baseRequest,
  goal: z.enum(GOALS),
  categories,
  /** id tren hasil /api/trends/rank (maks 5). Isinya dicari ulang di server, bukan dipercaya dari client. */
  trendIds: z.array(z.string()).max(5),
  momentId: z.string().nullable(),
});
export type IdeasRequest = z.infer<typeof IdeasRequest>;

export const IdeaBrief = ContentIdea.pick({ title: true, hook: true, angle: true, format: true, trendOrMoment: true });
export type IdeaBrief = z.infer<typeof IdeaBrief>;

export const CaptionRequest = z.object({
  mode: z.enum(["caption", "headlineVariants"]),
  ...baseRequest,
  goal: z.enum(GOALS),
  idea: IdeaBrief.nullable(),
  /** Topik bebas (dipakai S8 untuk variasi headline poster). */
  brief: z.string().trim().max(300),
});
export type CaptionRequest = z.infer<typeof CaptionRequest>;

export const ScoreRequest = z.object({ brandKit: BrandKit, answers: WizardAnswers, caption: Caption });
export type ScoreRequest = z.infer<typeof ScoreRequest>;

export const RankedTrend = z.object({
  id: z.string(),
  nama: z.string(),
  deskripsi: z.string(),
  contohEksekusi: z.string(),
  platform: z.array(z.enum(PLATFORMS)),
  cocokUntuk: z.array(z.enum(BUSINESS_CATEGORIES)),
  sumber: z.array(z.object({ judul: z.string(), url: z.string() })),
  /** 0–100: 80% rubrik Decisions + 20% kecocokan kategori usaha (dihitung kode). */
  relevance: z.number().min(0).max(100),
  confidence: z.number().min(0).max(1),
  /** Tanggal kurasi data tren (YYYY-MM-DD): data kurasi, bukan real-time. */
  tanggalKurasi: z.string(),
});
export type RankedTrend = z.infer<typeof RankedTrend>;
export const RankData = z.object({ trends: z.array(RankedTrend).max(5) });
export type RankData = z.infer<typeof RankData>;

export { ContentIdeaList, HeadlineVariants, ScoreResult };

// Validasi ketat hasil model ---------------------------------------------------
export const CaptionChecked = Caption.extend({
  caption: z.string().trim().min(1),
  cta: z.string().trim().min(1),
  hashtags: z.array(z.string().min(2)).min(1).max(10),
});

/** Headline poster: maks 6 kata (brief S7), subheadline & CTA singkat. */
export const HEADLINE_MAX_WORDS = 6;
export const HeadlineVariantsChecked = z.object({
  variants: z
    .array(
      HeadlineVariant.extend({
        headline: z.string().trim().min(1).refine((h) => wordCount(h) <= HEADLINE_MAX_WORDS, `Headline maksimal ${HEADLINE_MAX_WORDS} kata`),
        subheadline: z.string().trim(),
        cta: z.string().trim().min(1),
      }),
    )
    .min(3)
    .max(5),
});

/** Rapikan caption dari model: hashtag diawali #, unik; platform dipaksa sesuai pilihan pengguna. */
export function normalizeCaptionFor(platform: Platform) {
  return (raw: unknown): unknown => {
    if (!raw || typeof raw !== "object") return raw;
    const r = raw as Record<string, unknown>;
    return {
      ...r,
      platform,
      hashtags: Array.isArray(r.hashtags) ? normalizeHashtags(r.hashtags.map(String)).slice(0, 10) : r.hashtags,
    };
  };
}

/** Rapikan ide dari model: platform dipaksa sesuai pilihan; nama tren/momen disamakan dengan nama baku di daftar. */
export function normalizeIdeasFor(platform: Platform, knownNames: readonly string[]) {
  return (raw: unknown): unknown => {
    const list = (raw as { ideas?: unknown })?.ideas;
    if (!Array.isArray(list)) return raw;
    return {
      ideas: list.slice(0, 10).map((i) => {
        if (!i || typeof i !== "object") return i;
        const idea = i as Record<string, unknown>;
        const ref = typeof idea.trendOrMoment === "string" ? idea.trendOrMoment.trim() : "";
        const lower = ref.toLowerCase();
        const canonical = ref
          ? knownNames.find((n) => n.toLowerCase() === lower) ??
            knownNames.find((n) => lower.includes(n.toLowerCase()) || (lower.length >= 8 && n.toLowerCase().includes(lower)))
          : undefined;
        return { ...idea, platform, trendOrMoment: canonical ?? ref };
      }),
    };
  };
}
