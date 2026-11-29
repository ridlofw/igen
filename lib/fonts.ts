// 12 font kurasi (IMPLEMENTATION_PLAN Bagian 6.6), self-hosted lewat next/font/google.
// Setiap font dipasang sebagai CSS variable di <html> (lihat app/layout.tsx), jadi poster
// cukup memakai `var(--font-...)`. `id` sama persis dengan enum HEADING_FONTS/BODY_FONTS di lib/schemas.ts.
import {
  Baloo_2,
  Bebas_Neue,
  DM_Sans,
  Fraunces,
  Inter,
  Lato,
  Lora,
  Montserrat,
  Nunito,
  Playfair_Display,
  Poppins,
  Work_Sans,
} from "next/font/google";

// preload: false → 12 font tidak di-preload di setiap halaman; file baru diunduh saat dipakai.
// Ekspor PNG memanggil document.fonts.load() dulu (components/poster/exportPng.ts).

// --- Heading ---
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", preload: false });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", preload: false });
const baloo2 = Baloo_2({ subsets: ["latin"], variable: "--font-baloo-2", preload: false });
const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair-display",
  preload: false,
});
const lora = Lora({ subsets: ["latin"], variable: "--font-lora", preload: false });
const bebasNeue = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-bebas-neue",
  preload: false,
});

// --- Body ---
const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", preload: false });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", preload: false });
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-poppins",
  preload: false,
});
const lato = Lato({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-lato",
  preload: false,
});
const workSans = Work_Sans({ subsets: ["latin"], variable: "--font-work-sans", preload: false });
const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat", preload: false });

export type FontRole = "heading" | "body";

export interface FontOption {
  /** Nama font, sama dengan nilai enum di lib/schemas.ts. */
  id: string;
  label: string;
  /** Nama CSS variable, mis. "--font-lato". Pakai lewat fontVar(). */
  cssVar: string;
  role: FontRole;
  /** font-family asli (nama ter-hash dari next/font + fallback). Dipakai untuk document.fonts.load(). */
  family: string;
  /** Bobot yang tersedia. Font variabel ditulis sebagai rentang representatif. */
  weights: number[];
}

type NextFont = { variable: string; style: { fontFamily: string } };

function opt(
  id: string,
  role: FontRole,
  font: NextFont,
  cssVar: string,
  weights: number[],
): FontOption {
  return { id, label: id, cssVar, role, family: font.style.fontFamily, weights };
}

const VAR_WEIGHTS = [400, 500, 600, 700, 800];

export const FONT_OPTIONS: readonly FontOption[] = [
  opt("Fraunces", "heading", fraunces, "--font-fraunces", VAR_WEIGHTS),
  opt("DM Sans", "heading", dmSans, "--font-dm-sans", VAR_WEIGHTS),
  opt("Baloo 2", "heading", baloo2, "--font-baloo-2", VAR_WEIGHTS),
  opt("Playfair Display", "heading", playfairDisplay, "--font-playfair-display", VAR_WEIGHTS),
  opt("Lora", "heading", lora, "--font-lora", [400, 500, 600, 700]),
  opt("Bebas Neue", "heading", bebasNeue, "--font-bebas-neue", [400]),
  opt("Nunito", "body", nunito, "--font-nunito", VAR_WEIGHTS),
  opt("Inter", "body", inter, "--font-inter", VAR_WEIGHTS),
  opt("Poppins", "body", poppins, "--font-poppins", [400, 600, 700]),
  opt("Lato", "body", lato, "--font-lato", [400, 700]),
  opt("Work Sans", "body", workSans, "--font-work-sans", VAR_WEIGHTS),
  opt("Montserrat", "body", montserrat, "--font-montserrat", VAR_WEIGHTS),
];

/** Semua className variable font; dipasang sekali di <html> pada app/layout.tsx. */
export const fontVariables = [
  fraunces,
  dmSans,
  baloo2,
  playfairDisplay,
  lora,
  bebasNeue,
  nunito,
  inter,
  poppins,
  lato,
  workSans,
  montserrat,
]
  .map((f) => f.variable)
  .join(" ");

export function getFont(id: string): FontOption {
  const f = FONT_OPTIONS.find((o) => o.id === id);
  if (!f) throw new Error(`Font tidak ada di daftar kurasi: ${id}`);
  return f;
}

/** Nilai CSS font-family untuk dipakai di style, mis. fontVar("Lato") → "var(--font-lato)". */
export function fontVar(id: string): string {
  return `var(${getFont(id).cssVar})`;
}
