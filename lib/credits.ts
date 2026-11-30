// RUPA — gating paket untuk ekspor (Bagian 5.2). Kode murni, tanpa efek samping.
// S5 hanya mengisi aturan ekspor. Logika kredit AI, top-up, dan pembelian paket dibuat di S10.
import type { Plan } from "./store";

/**
 * Biaya kredit per aksi AI (Bagian 5.2). Satu aksi pengguna = satu potongan, walau memanggil beberapa route
 * (mis. "Set ide konten" = rank tren + ide; "Caption + skor" = caption + skor). Hitung ulang skor saja (tanpa
 * membuat caption baru) tidak tercantum di 5.2 → gratis (hanya memakai Decisions API).
 */
export const CREDIT_COST = {
  refine: 1,
  ideas: 1,
  caption: 1,
  headlines: 1,
  script: 2,
  voiceover: 3,
} as const;

/** Semua format ekspor Brand Kit (Bagian 1.2). Impor JSON TIDAK termasuk: impor selalu gratis. */
export const EXPORT_FORMATS = ["summary_png", "pdf", "prompt_pack", "json", "css", "tailwind", "canva"] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export const EXPORT_LABEL: Record<ExportFormat, { label: string; hint: string }> = {
  summary_png: { label: "Ringkasan 1 halaman (PNG)", hint: "Untuk dibagikan ke WhatsApp / Instagram" },
  pdf: { label: "PDF Brand Guideline", hint: "Untuk percetakan, desainer, atau karyawan" },
  prompt_pack: { label: "AI Prompt Pack (.md)", hint: "Tempel ke ChatGPT, Gemini, atau Claude" },
  json: { label: "Data Brand Kit (.json)", hint: "Cadangan; bisa diimpor ulang ke RUPA" },
  css: { label: "CSS variables (.css)", hint: "Untuk website atau toko online" },
  tailwind: { label: "Tailwind tokens (.css)", hint: "Untuk proyek Tailwind CSS 4" },
  canva: { label: "Daftar untuk Canva (.txt)", hint: "HEX dan nama font untuk Brand Kit Canva" },
};

/** Paket yang boleh mengekspor format berbayar. Gratis hanya boleh Ringkasan PNG (berwatermark). */
const PAID_PLANS: readonly Plan[] = ["brandkit_pro", "starter", "pro"];

export function canExport(plan: Plan, format: ExportFormat): boolean {
  if (format === "summary_png") return true;
  return PAID_PLANS.includes(plan);
}

/** Ringkasan PNG diberi watermark "Dibuat dengan RUPA" hanya di paket Gratis. */
export function needsWatermark(plan: Plan): boolean {
  return plan === "gratis";
}

/** Impor JSON selalu gratis, di paket apa pun (Bagian 1.2). */
export function canImport(): boolean {
  return true;
}
