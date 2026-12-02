// RUPA — stretch S11: cek tren terkini via Google Search Grounding (2 langkah) + cache per hari.
// Kode murni (tanpa server-only / DOM) supaya bisa diuji di vitest.
import { z } from "zod";
import { CATEGORY_LABEL, PLATFORM_LABEL, todayISO, type Platform } from "./content";
import { BUSINESS_CATEGORIES, loadTrends, type BusinessCategory } from "./curated";
import { PLATFORMS } from "./schemas";

export const LiveTrendsRequest = z.object({
  platform: z.enum(PLATFORMS),
  categories: z.array(z.enum(BUSINESS_CATEGORIES)).min(1),
});
export type LiveTrendsRequest = z.infer<typeof LiveTrendsRequest>;

export const LiveTrendAI = z.object({
  nama: z.string(),
  deskripsi: z.string(),
  contohEksekusi: z.string(),
  sourceUrls: z.array(z.string()).describe("Pilih URL sumber yang ada di daftar kutipan saja"),
});

export const LiveTrendsAI = z.object({ trends: z.array(LiveTrendAI) });
export const LiveTrendsStrict = z.object({
  trends: z
    .array(
      LiveTrendAI.extend({
        nama: z.string().trim().min(3).max(100),
        deskripsi: z.string().trim().min(15),
        contohEksekusi: z.string().trim().min(15),
      }),
    )
    .min(2)
    .max(5),
});

export const LiveTrendSource = z.object({ judul: z.string(), url: z.string() });
export const LiveTrendItem = z.object({
  nama: z.string(),
  deskripsi: z.string(),
  contohEksekusi: z.string(),
  sumber: z.array(LiveTrendSource),
});
export const LiveTrendsData = z.object({
  trends: z.array(LiveTrendItem),
  checkedAt: z.string(),
  grounded: z.boolean(),
});
export type LiveTrendsData = z.infer<typeof LiveTrendsData>;

export type GroundedCitation = { title: string; url: string };

export function liveTrendsSearchPrompt(platform: Platform, categories: readonly BusinessCategory[], today = todayISO()): string {
  const cats = categories.filter((c) => c !== "umum").map((c) => CATEGORY_LABEL[c]).join(", ") || "UMKM umum";
  return [
    `Tanggal hari ini: ${today}.`,
    `Carikan 3 sampai 4 tren format konten dan pemasaran media sosial Indonesia terbaru untuk UMKM kategori "${cats}" di platform ${PLATFORM_LABEL[platform]}.`,
    "Fokus pada format konten yang praktis diproduksi dengan HP (bukan kampanye brand besar).",
    "Tulis ringkasan singkat tiap tren dalam bahasa Indonesia awam beserta contoh eksekusi nyata dan sumbernya.",
  ].join("\n");
}

export const LIVE_TRENDS_FORMAT_SYSTEM = [
  "Kamu merapikan hasil pencarian tren media sosial menjadi JSON terstruktur untuk pemilik UMKM Indonesia.",
  "Tulis dalam bahasa Indonesia awam, kalimat pendek dan praktis.",
  "Untuk sourceUrls, HANYA gunakan URL yang persis ada pada daftar sumber terverifikasi yang diberikan. Jangan mengarang URL baru.",
].join(" ");

export function liveTrendsFormatPrompt(
  platform: Platform,
  categories: readonly BusinessCategory[],
  rawText: string,
  citations: readonly GroundedCitation[],
): string {
  const cats = categories.filter((c) => c !== "umum").map((c) => CATEGORY_LABEL[c]).join(", ") || "UMKM umum";
  const citeBlock = citations.length
    ? citations.map((c, i) => `${i + 1}. ${c.title} — ${c.url}`).join("\n")
    : "(tidak ada URL kutipan dari pencarian)";
  return [
    `Platform: ${PLATFORM_LABEL[platform]}. Kategori usaha: ${cats}.`,
    "",
    "Ringkasan hasil pencarian Google Search:",
    rawText,
    "",
    "Daftar sumber terverifikasi (url_citation):",
    citeBlock,
    "",
    "Tugas: ekstrak 3 sampai 4 tren konten paling relevan ke field `trends`.",
    "- nama: nama tren singkat (3–8 kata).",
    "- deskripsi: 1–2 kalimat penjelasan tren.",
    "- contohEksekusi: 1 kalimat contoh nyata untuk UMKM.",
    "- sourceUrls: pilih 1–2 URL dari daftar sumber terverifikasi di atas (kosongkan [] bila daftar kosong).",
  ].join("\n");
}

export function normalizeLiveTrends(raw: unknown): unknown {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.trends)) return raw;
  return {
    ...r,
    trends: r.trends.slice(0, 5).map((t) =>
      t && typeof t === "object" && !Array.isArray(t)
        ? { ...t, sourceUrls: Array.isArray((t as { sourceUrls?: unknown }).sourceUrls) ? (t as { sourceUrls: unknown[] }).sourceUrls.map(String) : [] }
        : t,
    ),
  };
}

/** Kunci sumber hanya ke daftar `citations` asli dari Google Search (mencegah URL karangan model). */
export function assembleLiveTrends(
  ai: z.infer<typeof LiveTrendsAI>,
  citations: readonly GroundedCitation[],
  checkedAt: string,
  grounded: boolean,
): LiveTrendsData {
  const byUrl = new Map<string, GroundedCitation>();
  for (const c of citations) {
    if (c.url.startsWith("https://") && !byUrl.has(c.url)) byUrl.set(c.url, c);
  }
  const fallbackCitation = citations.find((c) => c.url.startsWith("https://"));
  return {
    checkedAt,
    grounded: grounded && byUrl.size > 0,
    trends: ai.trends.map((t) => {
      const matched = t.sourceUrls
        .map((u) => byUrl.get(u.trim()))
        .filter((c): c is GroundedCitation => !!c);
      const picked = matched.length ? matched : fallbackCitation ? [fallbackCitation] : [];
      return {
        nama: t.nama,
        deskripsi: t.deskripsi,
        contohEksekusi: t.contohEksekusi,
        sumber: picked.map((c) => ({ judul: c.title, url: c.url })),
      };
    }),
  };
}

/** Tren cadangan dari dataset kurasi lokal untuk mode mock atau fallback. */
export function curatedFallbackTrends(
  platform: Platform,
  categories: readonly BusinessCategory[],
  checkedAt = todayISO(),
): LiveTrendsData {
  const catSet = new Set(categories);
  const all = loadTrends();
  const scored = all
    .map((t) => {
      const plat = t.platform.includes(platform) ? 2 : 0;
      const cats = t.cocokUntuk.filter((c) => c !== "umum" && catSet.has(c)).length;
      return { t, score: plat + cats };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  return {
    checkedAt,
    grounded: false,
    trends: scored.map(({ t }) => ({
      nama: t.nama,
      deskripsi: t.deskripsi,
      contohEksekusi: t.contohEksekusi,
      sumber: t.sumber,
    })),
  };
}

// ---------------------------------------------------------------------------
// Cache harian in-memory (hanya untuk hasil live yang ter-grounding)
// ---------------------------------------------------------------------------
export function liveTrendsCacheKey(platform: Platform, categories: readonly BusinessCategory[], day = todayISO()): string {
  const cats = [...new Set(categories)].sort().join(",");
  return `${day}:${platform}:${cats}`;
}

export class DailyTrendCache<V> {
  private map = new Map<string, V>();
  constructor(private readonly maxEntries = 100) {}

  get(key: string): V | undefined {
    return this.map.get(key);
  }

  set(key: string, value: V): void {
    if (this.map.size >= this.maxEntries) {
      const oldest = this.map.keys().next().value;
      if (oldest !== undefined) this.map.delete(oldest);
    }
    this.map.set(key, value);
  }

  clear(): void {
    this.map.clear();
  }
}
