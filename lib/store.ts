// IGEN — state aplikasi di browser (Zustand + persist ke localStorage). Tanpa DB/auth server; tersedia Mode Demo login simulasi.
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

/** Sesi login simulasi (A2, Mode Demo lokal di browser). */
export type DemoUser = {
  name: string;
  loggedInAt: string;
};

type RupaState = {
  demoUser: DemoUser | null;
  brands: Record<string, StoredBrand>;
  activeBrandId: string | null;
  credits: number;
  plan: Plan;
  wizardDraft: WizardDraft;
  wizardStep: number;
  concepts: ConceptsResult | null;
};

type RupaActions = {
  /** Masuk ke workspace Mode Demo di browser. */
  demoLogin: (name?: string) => void;
  /** Keluar dari sesi demo tanpa menghapus Brand Kit tersimpan. */
  demoLogout: () => void;
  /** Simpan brand baru + versi pertama; mengembalikan id dan menjadikannya brand aktif. */
  addBrand: (input: NewBrandInput) => string;
  /** Ubah brand (tanpa membuat versi). `patch` boleh berupa fungsi. */
  updateBrand: (
    id: string,
    patch: Partial<Omit<StoredBrand, "id" | "createdAt">> | ((b: StoredBrand) => Partial<StoredBrand>),
  ) => void;
  /** Hapus brand dari penyimpanan lokal dan perbarui activeBrandId bila perlu. */
  deleteBrand: (id: string) => void;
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
  demoUser: null,
  brands: {},
  activeBrandId: null,
  credits: FREE_CREDITS,
  plan: "gratis",
  wizardDraft: emptyDraft(),
  wizardStep: 0,
  concepts: null,
};

/** Tipe nilai yang boleh ditimpa: field `null` di nilai awal boleh berisi string/null; selain itu tipenya harus sama. */
function sameKind(v: unknown, base: unknown): boolean {
  if (base === null) return v === null || typeof v === "string";
  if (Array.isArray(base)) return Array.isArray(v);
  return typeof v === typeof base;
}

/** Draf wizard: mulai dari draf kosong, timpa hanya field yang bentuknya benar (audience digabung per-field). */
export function mergeDraft(saved: unknown): WizardDraft {
  const base = emptyDraft() as Record<string, unknown>;
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return base as WizardDraft;
  const src = saved as Record<string, unknown>;
  for (const k of Object.keys(base)) {
    const v = src[k];
    if (v === undefined) continue;
    if (k === "audience") {
      const aud = base.audience as Record<string, unknown>;
      if (v && typeof v === "object" && !Array.isArray(v)) {
        for (const ak of Object.keys(aud)) {
          const av = (v as Record<string, unknown>)[ak];
          if (av !== undefined && sameKind(av, aud[ak])) aud[ak] = av;
        }
      }
    } else if (sameKind(v, base[k])) base[k] = v;
  }
  return base as WizardDraft;
}

/** Gabungkan state tersimpan ke state awal dengan aman (dipakai `persist.merge`). */
export function mergePersisted(persisted: unknown, current: RupaStore): RupaStore {
  if (!persisted || typeof persisted !== "object") return current;
  const p = persisted as Record<string, unknown>;
  const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
  const out: RupaStore = { ...current };
  if (p.demoUser === null) out.demoUser = null;
  else if (isObj(p.demoUser) && typeof p.demoUser.name === "string" && p.demoUser.name.trim() && typeof p.demoUser.loggedInAt === "string") {
    out.demoUser = { name: p.demoUser.name.trim(), loggedInAt: p.demoUser.loggedInAt };
  }
  if (isObj(p.brands)) out.brands = p.brands as RupaState["brands"];
  if (typeof p.activeBrandId === "string" || p.activeBrandId === null) out.activeBrandId = p.activeBrandId;
  if (typeof p.credits === "number" && Number.isFinite(p.credits)) out.credits = Math.max(0, p.credits);
  if (typeof p.plan === "string" && ["gratis", "brandkit_pro", "starter", "pro"].includes(p.plan)) out.plan = p.plan as Plan;
  if (typeof p.wizardStep === "number" && Number.isInteger(p.wizardStep) && p.wizardStep >= 0) out.wizardStep = p.wizardStep;
  out.wizardDraft = mergeDraft(p.wizardDraft);
  if (
    p.concepts === null ||
    (isObj(p.concepts) && isObj(p.concepts.answers) && isObj(p.concepts.data) && Array.isArray(p.concepts.data.concepts))
  ) {
    out.concepts = p.concepts as RupaState["concepts"];
  }
  return out;
}

export const STORE_KEY = "igen-store";
export const LEGACY_STORE_KEY = "rupa-store";

const compatStorage = () => {
  if (typeof localStorage === "undefined") {
    return {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    };
  }
  return {
    getItem: (name: string): string | null => localStorage.getItem(name) ?? localStorage.getItem(LEGACY_STORE_KEY),
    setItem: (name: string, value: string): void => localStorage.setItem(name, value),
    removeItem: (name: string): void => {
      localStorage.removeItem(name);
      localStorage.removeItem(LEGACY_STORE_KEY);
    },
  };
};

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------
export const useRupaStore = create<RupaStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      demoLogin: (name) =>
        set({
          demoUser: {
            name: name?.trim() || "Pemilik UMKM Demo",
            loggedInAt: now(),
          },
        }),

      demoLogout: () => set({ demoUser: null }),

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
        set((s) => ({
          brands: { ...s.brands, [id]: brand },
          activeBrandId: id,
          demoUser: s.demoUser ?? { name: brand.name || "Pemilik UMKM Demo", loggedInAt: at },
        }));
        return id;
      },

      importBrand: (brand) => {
        const id = get().brands[brand.id] ? newId(get().brands) : brand.id;
        set((s) => ({
          brands: { ...s.brands, [id]: { ...brand, id } },
          activeBrandId: id,
          demoUser: s.demoUser ?? { name: brand.name || "Pemilik UMKM Demo", loggedInAt: now() },
        }));
        return id;
      },

      updateBrand: (id, patch) =>
        set((s) => {
          const cur = s.brands[id];
          if (!cur) return s;
          const p = typeof patch === "function" ? patch(cur) : patch;
          return { brands: { ...s.brands, [id]: { ...cur, ...p, id, createdAt: cur.createdAt, updatedAt: now() } } };
        }),

      deleteBrand: (id) =>
        set((s) => {
          if (!s.brands[id]) return s;
          const next = { ...s.brands };
          delete next[id];
          let activeBrandId = s.activeBrandId;
          if (activeBrandId === id) {
            const rest = Object.values(next).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
            activeBrandId = rest[0]?.id ?? null;
          }
          return { brands: next, activeBrandId };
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
      name: STORE_KEY,
      version: 1,
      storage: createJSONStorage(compatStorage),
      // localStorage lama / rusak (mis. wizardDraft kosong) tidak boleh membuat halaman crash:
      // nilai tersimpan ditimpa ke atas nilai awal, dan field yang bentuknya salah dibuang.
      merge: (persisted, current) => mergePersisted(persisted, current),
      partialize: (s): RupaState => ({
        demoUser: s.demoUser,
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
