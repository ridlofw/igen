"use client";

// Bagian bersama 3 template poster (S8): teks auto-fit yang bisa diedit, wordmark/logo, tombol CTA, watermark.
// Aturan S1: font lewat fontVar() (CSS variable), tanpa italic, <img> biasa (bukan next/image).
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type Ref } from "react";
import { fontVar, getFont } from "@/lib/fonts";
import { isCapsFont, TEXT_LIMITS, WATERMARK_H, cleanText, posterColors, posterLayout, type PosterColors, type PosterField, type PosterTemplate } from "@/lib/poster";
import type { Palette } from "@/lib/schemas";
import type { PosterSize } from "./PosterCanvas";

/** Bobot tebal tertinggi ≤ 700 yang tersedia untuk font itu. */
export function boldWeight(fontId: string): number {
  const w = getFont(fontId).weights.filter((x) => x <= 700);
  return w.length ? Math.max(...w) : 400;
}

export type PosterBrand = { name: string; headingFont: string; bodyFont: string };

/** Props yang sama untuk PosterPromo / PosterQuote / PosterProduct. */
export interface PosterProps {
  brand: PosterBrand;
  palette: Palette;
  size: PosterSize;
  headline: string;
  subtext: string;
  cta: string;
  /** Foto produk (data URL). Tanpa foto: latar grafis dari palet. */
  productImage?: string | null;
  /** Logo (data URL). Tanpa logo: wordmark dari nama brand. */
  logo?: string | null;
  /** Watermark "Dibuat dengan RUPA" di dalam poster (paket Gratis). */
  watermark: boolean;
  /** Lebar tampilan di layar (poster tetap dirender 1080 px). */
  displayWidth?: number;
  /** Ref ke node poster ukuran asli (yang diekspor). */
  ref?: Ref<HTMLDivElement>;
  /** Bila diisi, teks di poster bisa diketik langsung (contentEditable). */
  onChange?: (field: PosterField, value: string) => void;
  /** Dilaporkan bila teks tidak muat walau sudah diperkecil sampai ukuran minimum. */
  onOverflow?: (field: PosterField | "mark", overflow: boolean) => void;
}

/** Bundel bantu: warna, font, dan tata letak untuk satu template. */
export function usePosterTheme(template: PosterTemplate, p: Pick<PosterProps, "brand" | "palette" | "size" | "watermark">) {
  const colors = posterColors(template, p.palette);
  const layout = posterLayout(p.size, p.watermark);
  const caps = isCapsFont(p.brand.headingFont);
  return {
    colors,
    layout,
    caps,
    heading: fontVar(p.brand.headingFont),
    body: fontVar(p.brand.bodyFont),
    headingWeight: boldWeight(p.brand.headingFont),
    /** Bebas Neue sempit → boleh lebih besar. */
    headingBoost: caps ? 1.3 : 1,
  };
}

// ---------------------------------------------------------------------------
// PosterText — teks auto-fit (selalu DIKECILKAN, tidak pernah dipotong) + contentEditable tak-terkontrol
// ---------------------------------------------------------------------------
type FitArea =
  | { mode: "box"; width: number; height: number; vAlign?: "top" | "center" | "bottom" }
  | { mode: "line"; maxWidth: number };

interface PosterTextProps {
  value: string;
  field: PosterField | "mark";
  area: FitArea;
  maxFont: number;
  minFont: number;
  lineHeight?: number;
  style?: CSSProperties;
  onChange?: (field: PosterField, value: string) => void;
  onOverflow?: (field: PosterField | "mark", overflow: boolean) => void;
  label: string;
}

/**
 * Cari ukuran font terbesar (maxFont → minFont) yang membuat teks MUAT utuh:
 * mode "box": tinggi & lebar isi ≤ kotak; mode "line": satu baris ≤ maxWidth.
 * Diukur pada ukuran asli 1080 px (transform skala ada di pembungkus PosterCanvas, jadi tidak memengaruhi).
 * Diukur ulang saat teks berubah dan setelah font selesai dimuat (agar tidak memakai metrik font cadangan).
 */
function fitFont(el: HTMLElement, area: FitArea, maxFont: number, minFont: number): { size: number; fits: boolean } {
  if (area.mode === "box") {
    // Utamakan TANPA memotong kata di tengah: kecilkan font sampai kata terpanjang muat. Hanya bila pada
    // ukuran minimum satu kata masih lebih lebar dari kotak, izinkan kata dipecah (overflow-wrap: anywhere).
    el.style.overflowWrap = "normal";
    const whole = searchFont(el, area, maxFont, minFont);
    if (whole.fits) return whole;
    el.style.overflowWrap = "anywhere";
  }
  return searchFont(el, area, maxFont, minFont);
}

function searchFont(el: HTMLElement, area: FitArea, maxFont: number, minFont: number): { size: number; fits: boolean } {
  const fits = (size: number) => {
    el.style.fontSize = `${size}px`;
    if (area.mode === "box") return el.scrollHeight <= area.height && el.scrollWidth <= area.width;
    return el.scrollWidth <= area.maxWidth;
  };
  if (fits(maxFont)) return { size: maxFont, fits: true };
  if (!fits(minFont)) return { size: minFont, fits: false };
  let lo = minFont;
  let hi = maxFont;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (fits(mid)) lo = mid;
    else hi = mid;
  }
  return { size: lo, fits: true };
}

export function PosterText({ value, field, area, maxFont, minFont, lineHeight = 1.1, style, onChange, onOverflow, label }: PosterTextProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(maxFont);
  const [fontTick, setFontTick] = useState(0);
  const editable = !!onChange && field !== "mark";
  const areaKey = area.mode === "box" ? `b${area.width}x${area.height}` : `l${area.maxWidth}`;

  // Sinkronkan teks ke DOM hanya bila beda (dan tidak sedang diketik) → caret tidak melompat.
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && el.textContent !== value && document.activeElement !== el) el.textContent = value;
  }, [value]);

  // plaintext-only bila didukung (tanpa HTML tersisip); jika tidak, contentEditable biasa.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !editable) return;
    el.contentEditable = "plaintext-only";
    if (el.contentEditable !== "plaintext-only") el.contentEditable = "true";
  }, [editable]);

  // Muat font yang dipakai elemen ini, lalu ukur ulang saat font selesai dimuat.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const cs = getComputedStyle(el);
    let alive = true;
    const bump = () => alive && setFontTick((t) => t + 1);
    void document.fonts
      .load(`${cs.fontWeight} 64px ${cs.fontFamily}`)
      .catch(() => [])
      .then(() => document.fonts.ready)
      .then(bump);
    document.fonts.addEventListener("loadingdone", bump);
    return () => {
      alive = false;
      document.fonts.removeEventListener("loadingdone", bump);
    };
  }, [style?.fontFamily, style?.fontWeight]);

  // Ukur & kecilkan.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = fitFont(el, area, maxFont, minFont);
    el.style.fontSize = `${r.size}px`;
    setSize(r.size);
    onOverflow?.(field, !r.fits);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, fontTick, maxFont, minFont, areaKey, style?.fontFamily, style?.fontWeight, style?.letterSpacing, style?.textTransform]);

  const cap = field === "mark" ? 80 : TEXT_LIMITS[field];
  const common: CSSProperties = {
    fontSize: size,
    lineHeight,
    outline: "none",
    cursor: editable ? "text" : undefined,
    ...style,
  };

  const element = (
    <div
      ref={ref}
      role={editable ? "textbox" : undefined}
      aria-label={editable ? label : undefined}
      aria-multiline={editable ? false : undefined}
      spellCheck={false}
      data-poster-field={field}
      style={
        area.mode === "box"
          ? { ...common, width: "100%", flexShrink: 0 }
          : { ...common, display: "inline-block", whiteSpace: "nowrap", minWidth: "1ch" }
      }
      onInput={
        editable
          ? (e) => {
              const el = e.currentTarget;
              const raw = el.textContent ?? "";
              const next = cleanText(field as PosterField, raw, { keepTrailingSpace: true });
              if (next !== raw) {
                el.textContent = next;
                const sel = window.getSelection();
                if (sel) {
                  sel.selectAllChildren(el);
                  sel.collapseToEnd();
                }
              }
              onChange?.(field as PosterField, next);
            }
          : undefined
      }
      onBlur={
        editable
          ? (e) => {
              const el = e.currentTarget;
              const next = cleanText(field as PosterField, el.textContent ?? "");
              if (el.textContent !== next) el.textContent = next;
              onChange?.(field as PosterField, next);
            }
          : undefined
      }
      onKeyDown={editable ? (e) => e.key === "Enter" && e.preventDefault() : undefined}
      onPaste={
        editable
          ? (e) => {
              e.preventDefault();
              const text = e.clipboardData.getData("text/plain").replace(/[\r\n\t]+/g, " ");
              // execCommand dipakai karena satu-satunya cara memasukkan teks sambil menjaga undo & caret.
              document.execCommand("insertText", false, text.slice(0, cap));
            }
          : undefined
      }
    />
  );

  if (area.mode === "line") {
    return <div style={{ display: "inline-block", maxWidth: area.maxWidth, overflow: "visible" }}>{element}</div>;
  }
  const justify = area.vAlign === "center" ? "center" : area.vAlign === "bottom" ? "flex-end" : "flex-start";
  return (
    <div style={{ width: area.width, height: area.height, overflow: "hidden", display: "flex", flexDirection: "column", justifyContent: justify, flexShrink: 0 }}>
      {element}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Logo / wordmark, tombol CTA, watermark
// ---------------------------------------------------------------------------
export function Mark({
  brand,
  logo,
  color,
  maxWidth,
  height,
  onOverflow,
}: {
  brand: PosterBrand;
  logo?: string | null;
  color: string;
  maxWidth: number;
  height: number;
  onOverflow?: PosterProps["onOverflow"];
}) {
  if (logo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logo} alt={`Logo ${brand.name}`} style={{ display: "block", height, maxWidth, width: "auto", objectFit: "contain", objectPosition: "left center" }} />
    );
  }
  const caps = isCapsFont(brand.headingFont);
  return (
    <div style={{ height, display: "flex", alignItems: "center", flexShrink: 0 }}>
      <PosterText
        value={brand.name}
        field="mark"
        label="Nama brand"
        area={{ mode: "line", maxWidth }}
        maxFont={caps ? Math.round(height * 0.95) : Math.round(height * 0.68)}
        minFont={20}
        lineHeight={1}
        onOverflow={onOverflow}
        style={{
          fontFamily: fontVar(brand.headingFont),
          fontWeight: boldWeight(brand.headingFont),
          color,
          textTransform: caps ? "uppercase" : undefined,
          letterSpacing: caps ? 2 : -0.5,
        }}
      />
    </div>
  );
}

export function CtaBadge({
  text,
  colors,
  body,
  maxWidth,
  fontSize,
  onChange,
  onOverflow,
}: {
  text: string;
  colors: PosterColors;
  body: string;
  maxWidth: number;
  fontSize: number;
  onChange?: PosterProps["onChange"];
  onOverflow?: PosterProps["onOverflow"];
}) {
  const padX = Math.round(fontSize * 1.1);
  const padY = Math.round(fontSize * 0.55);
  return (
    <div
      data-poster-cta
      style={{
        display: "inline-flex",
        alignSelf: "flex-start",
        alignItems: "center",
        padding: `${padY}px ${padX}px`,
        borderRadius: 999,
        background: colors.badgeBg,
        border: colors.badgeBorder ? `4px solid ${colors.badgeBorder}` : undefined,
        flexShrink: 0,
        maxWidth,
        boxSizing: "border-box",
      }}
    >
      <PosterText
        value={text}
        field="cta"
        label="Teks tombol ajakan"
        area={{ mode: "line", maxWidth: maxWidth - padX * 2 - 8 }}
        maxFont={fontSize}
        minFont={22}
        lineHeight={1.15}
        onChange={onChange}
        onOverflow={onOverflow}
        style={{ fontFamily: body, fontWeight: 700, color: colors.badgeText }}
      />
    </div>
  );
}

export function Watermark() {
  return (
    <div
      data-testid="poster-watermark"
      style={{
        position: "absolute",
        left: 0,
        bottom: 0,
        width: "100%",
        height: WATERMARK_H,
        background: "#111111",
        color: "#ffffff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 34,
        fontWeight: 600,
        letterSpacing: 1,
      }}
    >
      Dibuat dengan RUPA
    </div>
  );
}

/** Persegi isi (frame) tempat konten ditumpuk vertikal di dalam margin & zona aman. */
export function Frame({ layout, children }: { layout: ReturnType<typeof posterLayout>; children: React.ReactNode }) {
  const f = layout.frame;
  return (
    <div style={{ position: "absolute", left: f.left, top: f.top, width: f.width, height: f.height, display: "flex", flexDirection: "column" }}>
      {children}
    </div>
  );
}
