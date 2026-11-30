import { z } from "zod";
import { PLATFORMS } from "./schemas";
import momentsRaw from "../data/moments-id.json";
import trendsRaw from "../data/trends.json";

/**
 * Skema data kurasi buatan sendiri (S6): tren format konten + kalender momen Indonesia.
 * Tanpa "server-only" supaya bisa dipakai server maupun test. Data dimuat lewat
 * `loadTrends()` / `loadMoments()` (Zod memvalidasi setiap kali dimuat).
 */

export const BUSINESS_CATEGORIES = [
  "kuliner",
  "fashion",
  "kecantikan",
  "kerajinan",
  "jasa",
  "hampers_hadiah",
  "anak_keluarga",
  "umum",
] as const;
export type BusinessCategory = (typeof BUSINESS_CATEGORIES)[number];

/** Tanggal kalender asli (bukan hanya cocok pola), format YYYY-MM-DD. */
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD")
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }, "Tanggal tidak ada di kalender");

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "id harus huruf kecil-dengan-strip");

const sourceItem = z.object({
  judul: z.string().min(3),
  url: z.url().refine((u) => u.startsWith("https://"), "URL sumber harus https"),
});

const sources = z.array(sourceItem).min(1);

// ---------------------------------------------------------------------------
// Tren format konten
// ---------------------------------------------------------------------------
export const Trend = z.object({
  id: slug,
  nama: z.string().min(3).max(80),
  deskripsi: z.string().min(20),
  contohEksekusi: z.string().min(20),
  cocokUntuk: z.array(z.enum(BUSINESS_CATEGORIES)).min(1),
  platform: z.array(z.enum(PLATFORMS)).min(1),
  tanggalKurasi: isoDate,
  sumber: sources,
});
export type Trend = z.infer<typeof Trend>;

export const TrendList = z
  .array(Trend)
  .min(20, "Minimal 20 tren")
  .max(30, "Maksimal 30 tren")
  .superRefine((list, ctx) => {
    uniqueIds(list, ctx);
  });

// ---------------------------------------------------------------------------
// Kalender momen
// ---------------------------------------------------------------------------
/** Kalender mencakup Des 2026 – Des 2027. */
export const MOMENT_WINDOW = { start: "2026-12-01", end: "2027-12-31" } as const;

export const MOMENT_KINDS = ["hari_raya", "hari_nasional", "belanja", "musiman"] as const;

export const Moment = z
  .object({
    id: slug,
    nama: z.string().min(3).max(80),
    tanggalMulai: isoDate,
    tanggalSelesai: isoDate,
    ideAngle: z.string().min(20),
    kategoriCocok: z.array(z.enum(BUSINESS_CATEGORIES)).min(1),
    jenis: z.enum(MOMENT_KINDS),
    /** "pasti" = tanggal tetap/resmi; "perkiraan" = belum ditetapkan resmi (mis. sidang isbat, jadwal promo). */
    statusTanggal: z.enum(["pasti", "perkiraan"]),
    sumber: sources,
  })
  .refine((m) => m.tanggalSelesai >= m.tanggalMulai, {
    path: ["tanggalSelesai"],
    message: "tanggalSelesai tidak boleh sebelum tanggalMulai",
  })
  .refine((m) => m.tanggalMulai >= MOMENT_WINDOW.start && m.tanggalSelesai <= MOMENT_WINDOW.end, {
    path: ["tanggalMulai"],
    message: `Momen harus berada di ${MOMENT_WINDOW.start} s.d. ${MOMENT_WINDOW.end}`,
  });
export type Moment = z.infer<typeof Moment>;

export const MomentList = z
  .array(Moment)
  .min(15, "Minimal 15 momen")
  .superRefine((list, ctx) => {
    uniqueIds(list, ctx);
  });

function uniqueIds(list: { id: string }[], ctx: z.RefinementCtx) {
  const seen = new Set<string>();
  list.forEach((item, i) => {
    if (seen.has(item.id)) {
      ctx.addIssue({ code: "custom", path: [i, "id"], message: `id ganda: ${item.id}` });
    }
    seen.add(item.id);
  });
}

// ---------------------------------------------------------------------------
// Pemuat data (dipakai S7: /api/trends/rank & /api/ideas)
// ---------------------------------------------------------------------------
export function loadTrends(): Trend[] {
  return TrendList.parse(trendsRaw);
}

export function loadMoments(): Moment[] {
  return MomentList.parse(momentsRaw);
}

/** Momen yang rentangnya beririsan dengan [from, to] (YYYY-MM-DD), urut tanggalMulai. */
export function momentsBetween(moments: Moment[], from: string, to: string): Moment[] {
  return moments
    .filter((m) => m.tanggalMulai <= to && m.tanggalSelesai >= from)
    .sort((a, b) => a.tanggalMulai.localeCompare(b.tanggalMulai));
}
