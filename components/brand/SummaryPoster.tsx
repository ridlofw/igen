"use client";

// Ringkasan Brand Kit 1 halaman → PNG 1080×1920 (mesin ekspor S1: PosterCanvas + posterToPng).
// Watermark "Dibuat dengan IGEN" berada DI DALAM node yang diekspor (paket Gratis).
// Aturan S1: <img>/tanpa italic, font lewat fontVar(), node tampil mengecil lewat PosterCanvas.
import { Download, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PosterCanvas } from "@/components/poster/PosterCanvas";
import { downloadDataUrl, posterToPng } from "@/components/poster/exportPng";
import { Button } from "@/components/ui/button";
import { ensureContrast, readableTextOn } from "@/lib/color";
import { needsWatermark } from "@/lib/credits";
import { slugify } from "@/lib/export";
import { fontVar, getFont } from "@/lib/fonts";
import { PALETTE_ROLES } from "@/lib/schemas";
import { useRupaStore, type StoredBrand } from "@/lib/store";
import { ROLE_LABEL } from "./PaletteEditor";

function boldWeight(fontId: string) {
  const w = getFont(fontId).weights.filter((x) => x <= 700);
  return w.length ? Math.max(...w) : 400;
}

const clamp = (lines: number) =>
  ({ display: "-webkit-box", WebkitLineClamp: lines, WebkitBoxOrient: "vertical", overflow: "hidden" }) as const;

function SummaryNode({ brand, watermark }: { brand: StoredBrand; watermark: boolean }) {
  const { kit } = brand;
  const p = kit.visual.palette;
  const bg = p.neutralLight;
  const headingColor = ensureContrast(p.primary, bg, 4.5);
  const text = ensureContrast(p.neutralDark, bg, 7);
  const muted = ensureContrast(p.neutralDark, bg, 4.5);
  const heading = fontVar(kit.visual.headingFont);
  const body = fontVar(kit.visual.bodyFont);
  const isCaps = kit.visual.headingFont === "Bebas Neue";
  const persona = kit.strategy.personas[0];
  const label = { fontSize: 28, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase", color: muted, marginBottom: 20 } as const;

  return (
    <>
      <div style={{ position: "absolute", left: 0, top: 0, width: "100%", height: 36, background: p.primary }} />
      <div style={{ position: "absolute", right: -140, top: -140, width: 420, height: 420, borderRadius: "50%", background: p.secondary, opacity: 0.55 }} />
      <div style={{ position: "absolute", left: 80, right: 80, top: 110, bottom: watermark ? 150 : 80, display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase", color: muted }}>Ringkasan Brand · {kit.mood}</div>
        <div
          style={{
            fontFamily: heading,
            fontWeight: boldWeight(kit.visual.headingFont),
            fontSize: isCaps ? 150 : 112,
            lineHeight: 1,
            color: headingColor,
            marginTop: 24,
            textTransform: isCaps ? "uppercase" : undefined,
            overflowWrap: "anywhere",
            ...clamp(2),
          }}
        >
          {brand.name}
        </div>
        <div style={{ fontSize: 46, lineHeight: 1.25, color: text, marginTop: 24, ...clamp(2) }}>{kit.verbal.taglines[0]}</div>
        <div style={{ fontSize: 30, lineHeight: 1.4, color: muted, marginTop: 20, ...clamp(3) }}>{kit.strategy.positioning}</div>

        <div style={{ marginTop: 56 }}>
          <div style={label}>Warna</div>
          <div style={{ display: "flex", gap: 14 }}>
            {PALETTE_ROLES.map((r) => (
              <div key={r} style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    height: 150,
                    borderRadius: 20,
                    background: p[r],
                    border: "2px solid rgba(0,0,0,0.12)",
                    display: "flex",
                    alignItems: "flex-end",
                    padding: 12,
                    color: readableTextOn(p[r]),
                    fontSize: 24,
                    fontWeight: 700,
                  }}
                >
                  Aa
                </div>
                <div style={{ fontSize: 24, fontWeight: 700, marginTop: 10, color: text }}>{p[r].toUpperCase()}</div>
                <div style={{ fontSize: 20, color: muted }}>{ROLE_LABEL[r].label}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ marginTop: 52, display: "flex", gap: 24 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={label}>Font judul</div>
            <div style={{ fontFamily: heading, fontWeight: boldWeight(kit.visual.headingFont), fontSize: 64, lineHeight: 1.1, color: headingColor, textTransform: isCaps ? "uppercase" : undefined }}>
              {kit.visual.headingFont}
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={label}>Font isi</div>
            <div style={{ fontFamily: body, fontSize: 64, lineHeight: 1.1, color: text }}>{kit.visual.bodyFont}</div>
          </div>
        </div>

        <div style={{ marginTop: 52 }}>
          <div style={label}>Gaya bicara</div>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
            {kit.verbal.toneAdjectives.map((t) => (
              <span key={t} style={{ padding: "12px 28px", borderRadius: 999, background: p.primary, color: ensureContrast(p.neutralLight, p.primary, 4.5), fontSize: 30, fontWeight: 600 }}>
                {t}
              </span>
            ))}
          </div>
          <div style={{ fontSize: 28, lineHeight: 1.4, color: text, marginTop: 20, ...clamp(3) }}>{kit.verbal.toneExplanation}</div>
        </div>

        {persona && (
          <div style={{ marginTop: 52, padding: 32, borderRadius: 28, background: "rgba(0,0,0,0.05)" }}>
            <div style={label}>Target pelanggan</div>
            <div style={{ fontFamily: heading, fontWeight: boldWeight(kit.visual.headingFont), fontSize: 42, color: headingColor, textTransform: isCaps ? "uppercase" : undefined }}>{persona.name}</div>
            <div style={{ fontSize: 26, color: muted, marginTop: 4 }}>
              {persona.age} · {persona.occupation}
            </div>
            <div style={{ fontSize: 28, lineHeight: 1.4, color: text, marginTop: 12, ...clamp(3) }}>{persona.description}</div>
          </div>
        )}

        <div style={{ marginTop: "auto", fontSize: 30, fontWeight: 600, color: headingColor, ...clamp(2) }}>
          {kit.verbal.hashtags.slice(0, 3).join("  ")}
        </div>
      </div>

      {watermark && (
        <div
          data-testid="summary-watermark"
          style={{
            position: "absolute",
            left: 0,
            bottom: 0,
            width: "100%",
            height: 100,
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
          Dibuat dengan IGEN
        </div>
      )}
    </>
  );
}

export function SummaryExport({ brand }: { brand: StoredBrand }) {
  const plan = useRupaStore((s) => s.plan);
  const watermark = needsWatermark(plan);
  const nodeRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  async function download() {
    if (!nodeRef.current) return;
    setBusy(true);
    setError(null);
    try {
      const url = await posterToPng(nodeRef.current, { size: "story" });
      downloadDataUrl(url, `${slugify(brand.name)}-ringkasan.png`);
    } catch {
      setError("Gambar belum berhasil dibuat. Coba lagi sebentar.");
    } finally {
      setBusy(false);
    }
  }

  const p = brand.kit.visual.palette;
  return (
    <div className="flex flex-col gap-3">
      <div ref={wrapRef} className="mx-auto w-full max-w-[280px] overflow-hidden rounded-xl border shadow-sm" style={{ aspectRatio: "1080 / 1920" }}>
        {width > 0 && (
          <PosterCanvas
            size="story"
            displayWidth={width}
            ref={nodeRef}
            style={{ background: p.neutralLight, fontFamily: fontVar(brand.kit.visual.bodyFont), color: p.neutralDark }}
          >
            <SummaryNode brand={brand} watermark={watermark} />
          </PosterCanvas>
        )}
      </div>
      <p className="text-center text-sm text-muted-foreground">
        {watermark ? "Paket Gratis: gambar diberi tulisan “Dibuat dengan IGEN”." : "Gambar tanpa watermark."} Ukuran 1080 × 1920 px.
      </p>
      {error && (
        <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          {error}
        </p>
      )}
      <Button type="button" onClick={download} disabled={busy || width === 0} className="h-12 w-full text-base" data-testid="summary-download">
        {busy ? <LoaderCircle className="animate-spin" aria-hidden /> : <Download aria-hidden />} {busy ? "Membuat gambar…" : "Unduh PNG"}
      </Button>
    </div>
  );
}
