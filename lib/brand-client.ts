// RUPA — panggilan route Brand Kit dari browser + jalur "Pakai contoh" tanpa server.
// Tidak meng-import lib/gemini (server-only). Fixture hanyalah JSON biasa.
import { z } from "zod";
import conceptsFixture from "../data/fixtures/kopi-senja/concepts.json";
import expandFixture from "../data/fixtures/kopi-senja/expand.json";
import { assembleBrandKit, assembleConceptCards } from "./brand";
import {
  AI_SOURCE,
  BrandConceptCardSet,
  BrandConceptLightSet,
  BrandKit,
  BrandKitAIStrict,
  RefineResponseData,
  type BrandConceptLight,
  type RefineRequest,
  type WizardAnswers,
} from "./schemas";

const Meta = z.object({
  source: z.enum(AI_SOURCE),
  model: z.string().nullable(),
  latencyMs: z.number().optional(),
  cached: z.boolean().optional(),
  fallbackReason: z.string().optional(),
});

export type AiMeta = z.infer<typeof Meta>;

/** Error dengan pesan yang sudah ramah untuk ditampilkan ke user. */
export class FriendlyError extends Error {}

export async function postJson<T extends z.ZodType>(url: string, body: unknown, dataSchema: T, signal?: AbortSignal) {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new FriendlyError("Koneksi ke server terputus. Cek internetmu, lalu coba lagi.");
  }
  let json: unknown;
  try {
    json = await res.json();
  } catch {
    throw new FriendlyError("Server sedang sibuk dan tidak menjawab dengan benar. Coba lagi sebentar lagi.");
  }
  if (!res.ok) {
    const msg = (json as { error?: unknown })?.error;
    if (res.status === 401) throw new FriendlyError("Sesi demo berakhir. Muat ulang halaman ini lalu masukkan kode akses lagi. Kreditmu tidak berkurang.");
    if (res.status === 429) throw new FriendlyError("Terlalu banyak permintaan dalam waktu singkat. Tunggu sebentar lalu coba lagi. Kreditmu tidak berkurang.");
    if (res.status === 503) throw new FriendlyError("Fitur AI sedang dimatikan oleh admin demo. Coba lagi nanti atau pakai contoh.");
    throw new FriendlyError(
      res.status === 400 && typeof msg === "string"
        ? `${msg} Periksa lagi jawabanmu.`
        : "Maaf, ada gangguan di server. Coba lagi sebentar lagi.",
    );
  }
  const parsed = Meta.extend({ data: dataSchema }).safeParse(json);
  if (!parsed.success) throw new FriendlyError("Hasil dari server tidak lengkap. Coba lagi.");
  return parsed.data as AiMeta & { data: z.infer<T> };
}

/** POST /api/brand/concepts → 3 kartu konsep (sudah berisi palet dari Color Engine). */
export function fetchConcepts(answers: WizardAnswers, signal?: AbortSignal) {
  return postJson("/api/brand/concepts", answers, BrandConceptCardSet, signal);
}

/** POST /api/brand/expand → Brand Kit lengkap untuk konsep terpilih (Rencana B). */
export function fetchBrandKit(answers: WizardAnswers, concept: BrandConceptLight, signal?: AbortSignal) {
  return postJson("/api/brand/expand", { answers, concept }, BrandKit, signal);
}

// ---------------------------------------------------------------------------
// "Pakai contoh": data Kopi Senja langsung di browser (selalu source "mock" → banner tampil).
// ---------------------------------------------------------------------------
export function exampleConcepts(answers: Pick<WizardAnswers, "baseColorHex">) {
  const set = BrandConceptLightSet.parse(conceptsFixture);
  return { source: "mock" as const, model: null, data: assembleConceptCards(set, answers) };
}

export function exampleBrandKit(concept: BrandConceptLight, userBaseHex: string | null) {
  const ai = BrandKitAIStrict.parse(expandFixture);
  return { source: "mock" as const, model: null, data: assembleBrandKit(ai, concept, userBaseHex) };
}

/** Strip field kartu (palette) supaya cocok dengan BrandConceptLight untuk body /expand. */
export function toLightConcept<C extends BrandConceptLight>(c: C): BrandConceptLight {
  return {
    conceptName: c.conceptName,
    oneLiner: c.oneLiner,
    mood: c.mood,
    headingFont: c.headingFont,
    bodyFont: c.bodyFont,
    baseColorHex: c.baseColorHex,
    toneAdjectives: c.toneAdjectives,
    tagline: c.tagline,
  };
}

/** POST /api/brand/refine → field baru untuk SATU bagian Brand Kit (S4). Penggabungan ke kit: lib/refine.ts. */
export function fetchRefine(body: RefineRequest, signal?: AbortSignal) {
  return postJson("/api/brand/refine", body, RefineResponseData, signal);
}
