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
  /** Simpan snapshot Brand Kit saat ini sebagai versi baru. */
  saveVersion: (id: string, label?: string) => void;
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

      updateBrand: (id, patch) =>
        set((s) => {
          const cur = s.brands[id];
          if (!cur) return s;
          const p = typeof patch === "function" ? patch(cur) : patch;
          return { brands: { ...s.brands, [id]: { ...cur, ...p, id, createdAt: cur.createdAt, updatedAt: now() } } };
        }),

      saveVersion: (id, label) =>
        set((s) => {
          const cur = s.brands[id];
          if (!cur) return s;
          const v: BrandVersion = {
            id: newId(Object.fromEntries(cur.versions.map((x) => [x.id, 1]))),
            savedAt: now(),
            label: label?.trim() || `Versi ${cur.versions.length + 1}`,
            kit: cur.kit,
          };
          return { brands: { ...s.brands, [id]: { ...cur, versions: [...cur.versions, v], updatedAt: v.savedAt } } };
        }),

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
