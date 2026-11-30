// RUPA — data & helper wizard (S3): draf jawaban, label bahasa awam, validasi per langkah, contoh caption.
// Aturan isi tetap dari Zod di lib/schemas.ts (WizardAnswers) — di sini tidak menduplikasi aturan.
import exampleAnswers from "../data/fixtures/kopi-senja/wizard.json";
import {
  AUDIENCE_AGES,
  AUDIENCE_AREA,
  AUDIENCE_GENDER,
  AUDIENCE_SEGMENTS,
  LANGUAGE_STYLE,
  MOOD,
  PLATFORMS,
  PRICE_RANGE,
  WizardAnswers,
  type BrandConceptLight,
  type Mood,
} from "./schemas";

type Answers = WizardAnswers;

// ---------------------------------------------------------------------------
// Draf (boleh belum lengkap; null = belum dipilih)
// ---------------------------------------------------------------------------
export type WizardDraft = {
  businessName: string;
  mainProduct: string;
  priceRange: Answers["priceRange"] | null;
  audience: {
    ages: Answers["audience"]["ages"];
    gender: Answers["audience"]["gender"] | null;
    area: Answers["audience"]["area"] | null;
    segments: Answers["audience"]["segments"];
  };
  personality: Answers["personality"];
  mood: Mood | null;
  baseColorHex: string | null;
  inspiration: string;
  language: Answers["language"] | null;
  platforms: Answers["platforms"];
  differentiator: string;
};

export function emptyDraft(): WizardDraft {
  return {
    businessName: "",
    mainProduct: "",
    priceRange: null,
    audience: { ages: [], gender: null, area: null, segments: [] },
    personality: [],
    mood: null,
    baseColorHex: null,
    inspiration: "",
    language: null,
    platforms: [],
    differentiator: "",
  };
}

/** Jawaban contoh "Kopi Senja" (fixture yang sama dengan mode mock). */
export function exampleDraft(): WizardDraft {
  return WizardAnswers.parse(exampleAnswers) as WizardDraft;
}

// ---------------------------------------------------------------------------
// Langkah wizard (Bagian 4.1) — 10 langkah, satu pertanyaan per layar
// ---------------------------------------------------------------------------
export type StepId =
  | "name"
  | "product"
  | "audience"
  | "personality"
  | "mood"
  | "color"
  | "inspiration"
  | "language"
  | "platforms"
  | "differentiator";

export const STEPS: { id: StepId; title: string; hint: string; fields: (keyof Answers)[] }[] = [
  { id: "name", title: "Apa nama usahamu?", hint: "Nama yang tertulis di kemasan atau akun sosmed-mu.", fields: ["businessName"] },
  {
    id: "product",
    title: "Kamu jual apa, dan harganya di kisaran mana?",
    hint: "Sebutkan produk utama. Harga dipakai untuk menentukan posisi brand.",
    fields: ["mainProduct", "priceRange"],
  },
  {
    id: "audience",
    title: "Siapa pembeli utamamu?",
    hint: "Boleh pilih lebih dari satu untuk usia dan kelompok.",
    fields: ["audience"],
  },
  {
    id: "personality",
    title: "Kalau brand-mu seorang manusia, dia seperti apa?",
    hint: "Pilih tepat 3 sifat.",
    fields: ["personality"],
  },
  { id: "mood", title: "Pilih suasana yang paling “kamu”", hint: "Ini menentukan arah warna, huruf, dan gaya foto.", fields: ["mood"] },
  {
    id: "color",
    title: "Sudah punya logo atau warna favorit?",
    hint: "Unggah logo supaya warnanya diambil otomatis, pilih warna sendiri, atau lewati saja.",
    fields: ["baseColorHex"],
  },
  {
    id: "inspiration",
    title: "Brand apa yang kamu suka gayanya, atau siapa pesaingmu?",
    hint: "Opsional. Membantu AI membuat konsep yang beda dari yang sudah ada.",
    fields: ["inspiration"],
  },
  { id: "language", title: "Gaya bahasa di sosmed-mu seperti apa?", hint: "Pilih satu.", fields: ["language"] },
  { id: "platforms", title: "Kamu paling aktif jualan di mana?", hint: "Boleh pilih lebih dari satu.", fields: ["platforms"] },
  {
    id: "differentiator",
    title: "Apa yang membuat produkmu beda?",
    hint: "Satu-dua kalimat. Misalnya bahan, cara buat, layanan, atau cerita di baliknya.",
    fields: ["differentiator"],
  },
];

/** Cek isian satu langkah memakai aturan Zod yang sama dengan server. */
export function isStepValid(step: number, draft: WizardDraft): boolean {
  const s = STEPS[step];
  if (!s) return false;
  return s.fields.every((f) => WizardAnswers.shape[f].safeParse(draft[f]).success);
}

export function toAnswers(draft: WizardDraft) {
  return WizardAnswers.safeParse(draft);
}

// ---------------------------------------------------------------------------
// Label bahasa awam untuk enum
// ---------------------------------------------------------------------------
export const PRICE_LABEL: Record<Answers["priceRange"], { label: string; note: string }> = {
  murah: { label: "Terjangkau", note: "Harga bersahabat, laku banyak" },
  menengah: { label: "Menengah", note: "Harga wajar, kualitas terjaga" },
  premium: { label: "Premium", note: "Harga lebih tinggi, kualitas istimewa" },
};

export const AGE_LABEL: Record<(typeof AUDIENCE_AGES)[number], string> = {
  "<18": "Di bawah 18",
  "18-24": "18–24 tahun",
  "25-34": "25–34 tahun",
  "35-44": "35–44 tahun",
  "45+": "45 tahun ke atas",
};
export const GENDER_LABEL: Record<(typeof AUDIENCE_GENDER)[number], string> = {
  perempuan: "Perempuan",
  "laki-laki": "Laki-laki",
  semua: "Semua",
};
export const AREA_LABEL: Record<(typeof AUDIENCE_AREA)[number], string> = {
  kota: "Kota",
  desa: "Desa",
  keduanya: "Kota & desa",
};
export const SEGMENT_LABEL: Record<(typeof AUDIENCE_SEGMENTS)[number], string> = {
  mahasiswa: "Mahasiswa",
  ibu_rumah_tangga: "Ibu rumah tangga",
  pekerja: "Pekerja kantoran",
  pelajar: "Pelajar sekolah",
  pengusaha: "Pemilik usaha",
  umum: "Umum",
};
export const LANGUAGE_LABEL: Record<(typeof LANGUAGE_STYLE)[number], { label: string; example: string }> = {
  formal: { label: "Formal", example: "“Silakan pesan melalui pesan langsung.”" },
  santai: { label: "Santai", example: "“Yuk, pesan lewat DM ya!”" },
  gaul: { label: "Gaul", example: "“Gas order, DM aja bestie!”" },
  campur_daerah: { label: "Campur bahasa daerah", example: "“Monggo, pesan lewat DM nggih!”" },
};
export const PLATFORM_LABEL: Record<(typeof PLATFORMS)[number], string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  shopee: "Shopee",
  wa_story: "WhatsApp Story",
};

export const PRICE_OPTIONS = PRICE_RANGE;
export const MOOD_OPTIONS = MOOD;

/** Kartu mood: deskripsi + warna contoh untuk "gambar" kartu (palet dihitung Color Engine). */
export const MOOD_CARD: Record<Mood, { desc: string; sampleHex: string }> = {
  "Hangat & Rumahan": { desc: "Seperti dapur ibu: akrab, nyaman, bikin kangen.", sampleHex: "#9a5b34" },
  "Minimalis Bersih": { desc: "Rapi, lega, tidak banyak hiasan.", sampleHex: "#3f5a73" },
  "Ceria & Colorful": { desc: "Penuh warna, riang, menarik perhatian.", sampleHex: "#f0545b" },
  "Elegan & Mewah": { desc: "Tenang, berkelas, terasa istimewa.", sampleHex: "#4b2f4f" },
  "Natural & Organik": { desc: "Dekat dengan alam, jujur, sederhana.", sampleHex: "#5f7a3a" },
  "Bold & Streetwear": { desc: "Berani, tegas, gaya anak jalanan.", sampleHex: "#e0222f" },
};

// ---------------------------------------------------------------------------
// Contoh caption pada kartu konsep.
// Rencana B: konsep ringan tidak membawa caption, jadi contoh ini DISUSUN KODE dari isi konsep
// (tagline) + pembeda produk & gaya bahasa dari wizard — tidak memanggil AI (3 konsep = 1 panggilan).
// Caption asli dibuat di Studio (S7).
// ---------------------------------------------------------------------------
const CTA: Record<Answers["language"], string> = {
  formal: "Silakan pesan melalui pesan langsung.",
  santai: "Yuk, pesan lewat DM ya!",
  gaul: "Gas order, DM aja!",
  campur_daerah: "Monggo pesan lewat DM, nggih!",
};

export function brandHashtag(name: string): string {
  const tag = name
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, "")
    .trim();
  return tag ? `#${tag}` : "";
}

export function sampleCaption(
  concept: BrandConceptLight,
  answers: Pick<Answers, "businessName" | "language" | "differentiator">,
) {
  const tag = brandHashtag(answers.businessName);
  const tagline = /[.!?]$/.test(concept.tagline.trim()) ? concept.tagline.trim() : `${concept.tagline.trim()}.`;
  const diff = answers.differentiator.trim().replace(/[.!?]*$/, ".");
  const body = diff.charAt(0).toUpperCase() + diff.slice(1);
  return [tagline, body, CTA[answers.language], tag].filter(Boolean).join(" ");
}
