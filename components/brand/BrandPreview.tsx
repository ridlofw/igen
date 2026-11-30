"use client";

// Preview live editor: mini poster (PosterCanvas S1, 1080×1080) + contoh caption.
// Warna dipakai APA ADANYA (tanpa ensureContrast) supaya pratinjau jujur sama dengan badge kontras.
import { useEffect, useRef, useState } from "react";
import { PosterCanvas } from "@/components/poster/PosterCanvas";
import { fontVar, getFont } from "@/lib/fonts";
import type { StoredBrand } from "@/lib/store";
import { sampleCaption } from "@/lib/wizard";

function boldWeight(fontId: string) {
  const w = getFont(fontId).weights.filter((x) => x <= 700);
  return w.length ? Math.max(...w) : 400;
}

export function BrandPreview({ brand }: { brand: StoredBrand }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { kit, answers } = brand;
  const p = kit.visual.palette;
  const tagline = kit.verbal.taglines[0] ?? "";
  const brandTag = kit.verbal.hashtags[0] ?? "";
  const isCaps = kit.visual.headingFont === "Bebas Neue";

  const base = sampleCaption({ ...brand.concept, tagline: tagline || brand.concept.tagline }, answers);
  const extraTags = kit.verbal.hashtags.slice(0, 3).filter((h) => h && !base.toLowerCase().includes(h.toLowerCase()));
  const caption = [base, ...extraTags].join(" ");

  return (
    <div className="flex flex-col gap-4" data-testid="brand-preview">
      <div ref={wrapRef} className="w-full overflow-hidden rounded-2xl border bg-muted shadow-sm" style={{ aspectRatio: "1 / 1" }}>
        {width > 0 && (
          <PosterCanvas
            size="feed"
            displayWidth={width}
            style={{ background: p.neutralLight, fontFamily: fontVar(kit.visual.bodyFont), color: p.neutralDark }}
          >
            <div style={{ position: "absolute", right: -170, top: -170, width: 640, height: 640, borderRadius: "50%", background: p.secondary }} />
            <div style={{ position: "absolute", right: 150, top: 290, width: 210, height: 210, borderRadius: "50%", background: p.accent }} />
            <div style={{ position: "absolute", left: 0, bottom: 0, width: "100%", height: 28, background: p.primary }} />
            <div style={{ position: "absolute", left: 96, right: 96, bottom: 150 }}>
              {brandTag && (
                <div
                  style={{
                    display: "inline-block",
                    padding: "14px 30px",
                    borderRadius: 999,
                    background: p.primary,
                    color: p.neutralLight,
                    fontSize: 34,
                    fontWeight: 600,
                    marginBottom: 36,
                  }}
                >
                  {brandTag}
                </div>
              )}
              <div
                data-testid="preview-heading"
                style={{
                  fontFamily: fontVar(kit.visual.headingFont),
                  fontWeight: boldWeight(kit.visual.headingFont),
                  fontSize: isCaps ? 170 : 128,
                  lineHeight: 1,
                  color: p.primary,
                  letterSpacing: isCaps ? 2 : -2,
                  textTransform: isCaps ? "uppercase" : undefined,
                  overflowWrap: "anywhere",
                }}
              >
                {brand.name}
              </div>
              <div data-testid="preview-tagline" style={{ fontSize: 50, lineHeight: 1.25, marginTop: 28, maxWidth: 820 }}>
                {tagline}
              </div>
            </div>
          </PosterCanvas>
        )}
      </div>

      <div className="rounded-2xl border bg-card p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2.5">
          <span
            className="flex size-9 items-center justify-center rounded-full text-sm font-bold"
            style={{ background: p.primary, color: p.neutralLight, fontFamily: fontVar(kit.visual.headingFont) }}
            aria-hidden
          >
            {brand.name.trim().charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{brandTag.replace(/^#/, "").toLowerCase() || brand.name}</div>
            <div className="text-xs text-muted-foreground">Contoh caption</div>
          </div>
        </div>
        <p className="text-sm leading-relaxed" data-testid="preview-caption">
          {caption}
        </p>
        <p className="mt-3 text-xs text-muted-foreground">Nada: {kit.verbal.toneAdjectives.filter(Boolean).join(" · ")}</p>
      </div>
    </div>
  );
}
