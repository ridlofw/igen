// RUPA — state aplikasi di browser (Zustand + persist ke localStorage). Tanpa DB/auth.
// Halaman yang membaca store WAJIB dirender hanya di browser (lihat components/BrowserOnly.tsx),
// karena isi localStorage tidak ada saat prerender di server.
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type {
  AiSource,
  BrandConceptCardSet,
  BrandConceptLight,
  BrandKit,
  WizardAnswers,
} from "./schemas";
import { purchaseResult, topUpResult } from "./credits";
import { emptyDraft, type WizardDraft } from "./wizard";

// ---------------------------------------------------------------------------
// Tipe
// ---------------------------------------------------------------------------
/** Paket (Bagian 5.2). Logika kredit/paket dibuat di S10; di sini hanya nilai awal. */
export type Plan = "gratis" | "brandkit_pro" | "starter" | "pro";
export const FREE_CREDITS = 10;

export type BrandVersion = {
  id: string;
  savedAt: string;
  label: string;
  kit: BrandKit;
};

export type StoredBrand = {
  id: string;
  /** Nama usaha dari wizard. */
  name: string;
  createdAt: string;
  updatedAt: string;
  /** Jawaban wizard asli (dipakai S4 refine & S7 skor, mis. gaya bahasa). */
  answers: WizardAnswers;
  /** Konsep ringan yang dipilih user di /concepts. */
  concept: BrandConceptLight;
  kit: BrandKit;
  /** Sumber Brand Kit (hasil /api/brand/expand). Bukan "live" → tampilkan SourceBanner. */
  source: AiSource;
  versions: BrandVersion[];
};

/** Hasil /api/brand/concepts terakhir, supaya /concepts tetap tampil setelah reload tanpa memanggil AI lagi. */
export type ConceptsResult = {
  answers: WizardAnswers;
  data: BrandConceptCardSet;
  source: AiSource;
  model: string | null;
  fallbackReason?: string;
  createdAt: string;
};

export type NewBrandInput = Pick<StoredBrand, "answers" | "concept" | "kit" | "source">;

type RupaState = {
  brands: Record<string, StoredBrand>;
  activeBrandId: string | null;
  credits: number;
  plan: Plan;
  wizardDraft: WizardDraft;
  wizardStep: number;
  concepts: ConceptsResult | null;
};

type RupaActions = {
  /** Simpan brand baru + versi pertama; mengembalikan id dan menjadikannya brand aktif. */
  addBrand: (input: NewBrandInput) => string;
  /** Ubah brand (tanpa membuat versi). `patch` boleh berupa fungsi. */
  updateBrand: (
    id: string,
    patch: Partial<Omit<StoredBrand, "id" | "createdAt">> | ((b: StoredBrand) => Partial<StoredBrand>),
  ) => void;
  /** Impor brand utuh dari berkas JSON (S5): versi dipertahankan, id baru jika sudah dipakai, jadi brand aktif. */
  importBrand: (brand: StoredBrand) => string;
  /** Simpan snapshot Brand Kit saat ini sebagai versi baru. Mengembalikan label versi. */
  saveVersion: (id: string, label?: string) => string | null;
  /**
   * Kembalikan Brand Kit ke versi tertentu. Jika kit sekarang belum tersimpan sebagai versi,
   * kit itu disimpan dulu otomatis supaya pengembalian bisa dibatalkan.
   */
  restoreVersion: (id: string, versionId: string) => void;
  /** Potong kredit (S4: "Perbaiki dengan AI" = 1 kredit). false jika kredit tidak cukup. */
  spendCredits: (n?: number) => boolean;
  /** S10 (SIMULASI, tanpa gateway): beli/naik paket. false jika paket tidak boleh dibeli. */
  purchasePlan: (target: Plan) => boolean;
  /** S10 (SIMULASI): top-up `packs` paket (50 kredit/paket). */
  topUp: (packs?: number) => void;
  /** S10: kembali ke paket Gratis + 10 kredit (untuk mengulang demo). Brand tidak disentuh. */
  resetDemoPlan: () => void;
  setActiveBrand: (id: string | null) => void;
  setWizardDraft: (patch: Partial<WizardDraft> | ((d: WizardDraft) => WizardDraft)) => void;
  setWizardStep: (step: number) => void;
  resetWizard: () => void;
  setConcepts: (result: ConceptsResult | null) => void;
};

export type RupaStore = RupaState & RupaActions;

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------
const now = () => new Date().toISOString();

function newId(taken: Record<string, unknown>): string {
  for (;;) {
    const id = crypto.randomUUID().split("-")[0];
    if (!taken[id]) return id;
  }
}

/** Dua Brand Kit sama isinya (dipakai untuk penanda "belum disimpan sebagai versi"). */
export function sameKit(a: BrandKit, b: BrandKit): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function makeVersion(b: StoredBrand, label: string): BrandVersion {
  return {
    id: newId(Object.fromEntries(b.versions.map((x) => [x.id, 1]))),
    savedAt: now(),
    label,
    kit: b.kit,
  };
}

const initialState: RupaState = {
  brands: {},
  activeBrandId: null,
  credits: FREE_CREDITS,
  plan: "gratis",
  wizardDraft: emptyDraft(),
  wizardStep: 0,
  concepts: null,
};

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------
export const useRupaStore = create<RupaStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      addBrand: (input) => {
        const id = newId(get().brands);
        const at = now();
        const brand: StoredBrand = {
          id,
          name: input.answers.businessName,
          createdAt: at,
          updatedAt: at,
          answers: input.answers,
          concept: input.concept,
          kit: input.kit,
          source: input.source,
          versions: [{ id: newId({}), savedAt: at, label: "Versi awal", kit: input.kit }],
        };
        set((s) => ({ brands: { ...s.brands, [id]: brand }, activeBrandId: id }));
        return id;
      },

      importBrand: (brand) => {
        const id = get().brands[brand.id] ? newId(get().brands) : brand.id;
        set((s) => ({ brands: { ...s.brands, [id]: { ...brand, id } }, activeBrandId: id }));
        return id;
      },

      updateBrand: (id, patch) =>
        set((s) => {
          const cur = s.brands[id];
          if (!cur) return s;
          const p = typeof patch === "function" ? patch(cur) : patch;
          return { brands: { ...s.brands, [id]: { ...cur, ...p, id, createdAt: cur.createdAt, updatedAt: now() } } };
        }),

      saveVersion: (id, label) => {
        const cur = get().brands[id];
        if (!cur) return null;
        const v = makeVersion(cur, label?.trim() || `Versi ${cur.versions.length + 1}`);
        set((s) => ({ brands: { ...s.brands, [id]: { ...cur, versions: [...cur.versions, v], updatedAt: v.savedAt } } }));
        return v.label;
      },

      restoreVersion: (id, versionId) =>
        set((s) => {
          const cur = s.brands[id];
          const target = cur?.versions.find((v) => v.id === versionId);
          if (!cur || !target) return s;
          const versions = [...cur.versions];
          if (!versions.some((v) => sameKit(v.kit, cur.kit))) {
            versions.push(makeVersion(cur, `Otomatis: sebelum kembali ke “${target.label}”`));
          }
          return { brands: { ...s.brands, [id]: { ...cur, kit: target.kit, versions, updatedAt: now() } } };
        }),

      spendCredits: (n = 1) => {
        if (get().credits < n) return false;
        set((s) => ({ credits: s.credits - n }));
        return true;
      },

      purchasePlan: (target) => {
        const r = purchaseResult({ plan: get().plan, credits: get().credits }, target);
        if (!r) return false;
        set(r);
        return true;
      },

      topUp: (packs = 1) => set((s) => ({ credits: topUpResult(s.credits, packs) })),

      resetDemoPlan: () => set({ plan: "gratis", credits: FREE_CREDITS }),

      setActiveBrand: (id) => set({ activeBrandId: id }),

      setWizardDraft: (patch) =>
        set((s) => ({ wizardDraft: typeof patch === "function" ? patch(s.wizardDraft) : { ...s.wizardDraft, ...patch } })),

      setWizardStep: (step) => set({ wizardStep: step }),

      resetWizard: () => set({ wizardDraft: emptyDraft(), wizardStep: 0 }),

      setConcepts: (result) => set({ concepts: result }),
    }),
    {
      name: "rupa-store",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s): RupaState => ({
        brands: s.brands,
        activeBrandId: s.activeBrandId,
        credits: s.credits,
        plan: s.plan,
        wizardDraft: s.wizardDraft,
        wizardStep: s.wizardStep,
        concepts: s.concepts,
      }),
    },
  ),
);
