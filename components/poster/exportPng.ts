import { getFontEmbedCSS, toPng } from "html-to-image";
import { POSTER_DIMENSIONS, type PosterSize } from "./PosterCanvas";

/**
 * Pastikan semua font yang dipakai di dalam node benar-benar sudah dimuat.
 * document.fonts.ready saja tidak cukup: font yang belum mulai diunduh tidak ditunggu.
 */
async function loadUsedFonts(node: HTMLElement): Promise<void> {
  const specs = new Set<string>();
  const elements = [node, ...Array.from(node.querySelectorAll<HTMLElement>("*"))];
  for (const el of elements) {
    if (!el.textContent?.trim()) continue;
    const cs = getComputedStyle(el);
    specs.add(`${cs.fontStyle} ${cs.fontWeight} 64px ${cs.fontFamily}`);
  }
  await Promise.all(
    Array.from(specs).map((spec) => document.fonts.load(spec).catch(() => [])),
  );
  await document.fonts.ready;
}

/**
 * html-to-image mendeteksi font yang dipakai lewat `node.style.fontFamily || getComputedStyle(...)`.
 * Elemen dengan style inline `font-family: var(--font-xxx)` (hasil fontVar()) terbaca sebagai teks
 * "var(--font-xxx)" yang tidak cocok dengan nama @font-face, sehingga font itu TIDAK tersemat di PNG
 * (hasilnya Times). Solusi: sementara ganti nilai inline berisi var() dengan nilai terhitung,
 * jalankan `fn`, lalu kembalikan. Hanya dipakai untuk getFontEmbedCSS (sinkron di awal).
 */
async function withResolvedInlineFonts<T>(node: HTMLElement, fn: () => Promise<T>): Promise<T> {
  const changed: Array<[HTMLElement, string]> = [];
  for (const el of [node, ...Array.from(node.querySelectorAll<HTMLElement>("*"))]) {
    const inline = el.style.fontFamily;
    if (inline.includes("var(")) {
      changed.push([el, inline]);
      el.style.fontFamily = getComputedStyle(el).fontFamily;
    }
  }
  try {
    return await fn();
  } finally {
    for (const [el, value] of changed) el.style.fontFamily = value;
  }
}

async function decodeImages(node: HTMLElement): Promise<void> {
  const imgs = Array.from(node.querySelectorAll("img"));
  await Promise.all(imgs.map((img) => img.decode().catch(() => undefined)));
}

export interface ExportPngOptions {
  size: PosterSize;
  /** Untuk uji: lewati penyematan font (hasilnya memakai font fallback). */
  skipFonts?: boolean;
}

/** Render node poster ukuran asli ke data URL PNG 1080×1080 / 1080×1920. */
export async function posterToPng(node: HTMLElement, { size, skipFonts }: ExportPngOptions) {
  const { width, height } = POSTER_DIMENSIONS[size];
  await loadUsedFonts(node);
  await decodeImages(node);

  const base = {
    width,
    height,
    canvasWidth: width,
    canvasHeight: height,
    pixelRatio: 1,
    skipAutoScale: true,
    style: { transform: "none", transformOrigin: "top left" },
  };

  if (skipFonts) return toPng(node, { ...base, skipFonts: true });

  // CSS @font-face disiapkan sekali (font jadi data URL) lalu dipakai untuk render,
  // supaya render tidak berlomba dengan unduhan font.
  // JANGAN pakai opsi preferredFontFormat: html-to-image 1.11 punya bug regex global
  // (lastIndex) yang menghapus src sebagian @font-face. Semua font next/font sudah woff2.
  const fontEmbedCSS = await withResolvedInlineFonts(node, () => getFontEmbedCSS(node));
  return toPng(node, { ...base, fontEmbedCSS });
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
