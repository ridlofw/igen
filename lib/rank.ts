// RUPA — Trend Matcher (S7): pertanyaan Decisions API per tren + penentuan 5 teratas. Kode murni (tanpa server-only).
// Satu panggilan decide() = 1 pertanyaan `score` (4 level) per tren. Kode yang menyusun peringkat; AI hanya menilai.
import { sharesCategory, PLATFORM_LABEL, type Platform, type RankedTrend } from "./content";
import type { BusinessCategory, Trend } from "./curated";
import type { DecisionQuestion } from "./gemini";
import type { BrandKit, DecisionAnswers, WizardAnswers } from "./schemas";

export const RANK_TOP_N = 5;
/** Bobot rubrik Decisions vs kecocokan kategori usaha (dihitung kode). */
const W_DECISION = 0.8;
const W_CATEGORY = 0.2;

export const RELEVANCE_LEVELS = [
  "Tidak relevan: tren ini tidak cocok dengan produk, pembeli, atau gaya brand.",
  "Kurang relevan: bisa dipaksakan, tapi terasa janggal untuk brand ini.",
  "Cukup relevan: bisa dipakai dengan penyesuaian.",
  "Sangat relevan: cocok langsung dengan produk, pembeli, dan gaya brand.",
] as const;

/** Kunci pertanyaan = "t" + nomor urut tren di daftar penuh (2 digit): t01, t02, … (cocok dengan fixture mock). */
export const trendKey = (indexInAll: number) => `t${String(indexInAll + 1).padStart(2, "0")}`;

/** Kandidat: tren yang platform-nya mencakup pilihan pengguna; bila kurang dari 5, pakai semua tren. */
export function candidateTrends(all: Trend[], platform: Platform): Trend[] {
  const onPlatform = all.filter((t) => t.platform.includes(platform));
  return onPlatform.length >= RANK_TOP_N ? onPlatform : all;
}

/** Ringkasan brand untuk input Decisions (hanya field yang dibutuhkan pertanyaan). */
export function rankInput(kit: BrandKit, a: WizardAnswers, platform: Platform): string {
  return [
    "BRAND",
    `Nama usaha: ${a.businessName}`,
    `Produk utama: ${a.mainProduct}`,
    `Kisaran harga: ${a.priceRange}`,
    `Pembeli utama: usia ${a.audience.ages.join(", ")}; ${a.audience.gender}; ${a.audience.area}; ${a.audience.segments.join(", ").replaceAll("_", " ")}`,
    `Posisi brand: ${kit.strategy.positioning}`,
    `Tone: ${kit.verbal.toneAdjectives.join(", ")}`,
    `Pembeda: ${a.differentiator}`,
    `PLATFORM YANG DIPILIH: ${PLATFORM_LABEL[platform]}`,
  ].join("\n");
}

export function rankQuestions(candidates: Trend[], all: Trend[], platform: Platform): Record<string, DecisionQuestion> {
  const questions: Record<string, DecisionQuestion> = {};
  for (const t of candidates) {
    questions[trendKey(all.findIndex((x) => x.id === t.id))] = {
      type: "score",
      instructions:
        `Seberapa relevan tren konten berikut untuk BRAND di atas bila dipakai di ${PLATFORM_LABEL[platform]}? ` +
        `Tren: "${t.nama}". Penjelasan: ${t.deskripsi} Contoh eksekusi: ${t.contohEksekusi}`,
      criteria: [...RELEVANCE_LEVELS],
    };
  }
  return questions;
}

/** Skor Decisions → 0..1: dibagi indeks level tertinggi (docs decisions-api: "divide by the highest level index"). */
export function normalizeScore(score: number, levels: number): number {
  return Math.min(1, Math.max(0, score / Math.max(1, levels - 1)));
}

export function rankTrends(
  decision: DecisionAnswers,
  candidates: Trend[],
  all: Trend[],
  categories: readonly BusinessCategory[],
  topN = RANK_TOP_N,
): RankedTrend[] {
  const ranked = candidates.map((t) => {
    const a = decision.answers[trendKey(all.findIndex((x) => x.id === t.id))];
    const norm = a?.type === "score" ? normalizeScore(a.score, RELEVANCE_LEVELS.length) : 0;
    const cat = sharesCategory(t.cocokUntuk, categories) ? 1 : 0;
    return {
      id: t.id,
      nama: t.nama,
      deskripsi: t.deskripsi,
      contohEksekusi: t.contohEksekusi,
      platform: t.platform,
      cocokUntuk: t.cocokUntuk,
      sumber: t.sumber.map(({ judul, url }) => ({ judul, url })),
      relevance: Math.round((W_DECISION * norm + W_CATEGORY * cat) * 100),
      confidence: a?.confidence ?? 0,
      tanggalKurasi: t.tanggalKurasi,
    } satisfies RankedTrend;
  });
  return ranked
    .sort((x, y) => y.relevance - x.relevance || y.confidence - x.confidence || x.id.localeCompare(y.id))
    .slice(0, topN);
}
