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
  json: { label: "Data Brand Kit (.json)", hint: "Cadangan; bisa diimpor ulang ke IGEN" },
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

/** Ringkasan PNG diberi watermark "Dibuat dengan IGEN" hanya di paket Gratis. */
export function needsWatermark(plan: Plan): boolean {
  return plan === "gratis";
}

/** Impor JSON selalu gratis, di paket apa pun (Bagian 1.2). */
export function canImport(): boolean {
  return true;
}

// ---------------------------------------------------------------------------
// S10 — Paket, harga, top-up, dan hitungan pembelian (Bagian 5.2). Kode murni; checkout hanya SIMULASI.
// ---------------------------------------------------------------------------

/** Poster (Poster Studio) bertanda air di Gratis DAN Brand Kit Pro; hanya Starter/Pro yang bebas (tabel 5.2). */
export function needsPosterWatermark(plan: Plan): boolean {
  return plan === "gratis" || plan === "brandkit_pro";
}

export const PLAN_ORDER: readonly Plan[] = ["gratis", "brandkit_pro", "starter", "pro"];

export type PlanInfo = {
  id: Plan;
  name: string;
  /** Harga rupiah; 0 = gratis. */
  price: number;
  /** "sekali" = sekali bayar, "bulan" = langganan bulanan, null = gratis. */
  period: "sekali" | "bulan" | null;
  /** Kredit AI per bulan menurut tabel 5.2. */
  monthlyCredits: number;
  brands: number;
  tagline: string;
};

export const PLANS: Record<Plan, PlanInfo> = {
  gratis: { id: "gratis", name: "Gratis", price: 0, period: null, monthlyCredits: 10, brands: 1, tagline: "Coba dulu, tanpa kartu." },
  brandkit_pro: { id: "brandkit_pro", name: "Brand Kit Pro", price: 79_000, period: "sekali", monthlyCredits: 10, brands: 1, tagline: "Bayar sekali, Brand Kit lengkap milikmu." },
  starter: { id: "starter", name: "Starter", price: 49_000, period: "bulan", monthlyCredits: 150, brands: 1, tagline: "Konten rutin tiap minggu." },
  pro: { id: "pro", name: "Pro", price: 129_000, period: "bulan", monthlyCredits: 500, brands: 3, tagline: "Untuk beberapa brand & konten harian." },
};

export const TOPUP = { price: 20_000, credits: 50 } as const;

/** Rupiah gaya Indonesia: 79000 → "Rp79.000" (titik dipasang manual agar sama di server dan browser). */
export function formatRupiah(n: number): string {
  return `Rp${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

export function planRank(plan: Plan): number {
  return PLAN_ORDER.indexOf(plan);
}

/** Paket `target` boleh dibeli dari paket `current` hanya bila lebih tinggi (tidak menurunkan / membeli ulang). */
export function canPurchase(current: Plan, target: Plan): boolean {
  return target !== "gratis" && planRank(target) > planRank(current);
}

/**
 * Hasil membeli paket. Langganan (Starter/Pro) menambah kredit bulanannya ke saldo; Brand Kit Pro tidak menambah
 * kredit (kuota 10/bulan sama dengan Gratis, tabel 5.2). Pembelian yang tidak boleh → null.
 */
export function purchaseResult(current: { plan: Plan; credits: number }, target: Plan): { plan: Plan; credits: number } | null {
  if (!canPurchase(current.plan, target)) return null;
  const add = PLANS[target].period === "bulan" ? PLANS[target].monthlyCredits : 0;
  return { plan: target, credits: current.credits + add };
}

/** Kredit setelah top-up `packs` paket (50 kredit/paket). */
export function topUpResult(credits: number, packs = 1): number {
  return credits + Math.max(0, Math.floor(packs)) * TOPUP.credits;
}

/** Jumlah paket top-up minimal supaya saldo cukup untuk `needed` kredit. */
export function packsNeeded(credits: number, needed: number): number {
  return Math.max(1, Math.ceil((needed - credits) / TOPUP.credits));
}

export function canAfford(credits: number, cost: number): boolean {
  return credits >= cost;
}
