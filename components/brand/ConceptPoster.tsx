"use client";

// Mini poster untuk kartu konsep — memakai PosterCanvas (S1) ukuran asli 1080×1080,
// diperkecil mengikuti lebar kartu. Warna dari palet Color Engine; kontras teks dijaga kode.
import { useEffect, useRef, useState } from "react";
import { PosterCanvas } from "@/components/poster/PosterCanvas";
import { ensureContrast } from "@/lib/color";
import { fontVar, getFont } from "@/lib/fonts";
import type { BrandConceptCard } from "@/lib/schemas";

function boldWeight(fontId: string) {
  const w = getFont(fontId).weights.filter((x) => x <= 700);
  return w.length ? Math.max(...w) : 400;
}

export function ConceptPoster({ concept, businessName }: { concept: BrandConceptCard; businessName: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const p = concept.palette;
  const bg = p.neutralLight;
  const headingColor = ensureContrast(p.primary, bg, 4.5);
  const textColor = ensureContrast(p.neutralDark, bg, 7);
  const pillText = ensureContrast(p.neutralLight, p.primary, 4.5);
  const heading = fontVar(concept.headingFont);
  const body = fontVar(concept.bodyFont);
  const isCaps = concept.headingFont === "Bebas Neue";

  return (
    <div ref={wrapRef} className="w-full overflow-hidden rounded-xl border bg-muted" style={{ aspectRatio: "1 / 1" }}>
      {width > 0 && (
        <PosterCanvas size="feed" displayWidth={width} style={{ background: bg, fontFamily: body, color: textColor }}>
          {/* elemen grafis */}
          <div
            style={{ position: "absolute", right: -160, top: -160, width: 620, height: 620, borderRadius: "50%", background: p.secondary, opacity: 0.9 }}
          />
          <div
            style={{ position: "absolute", right: 140, top: 300, width: 220, height: 220, borderRadius: "50%", background: p.accent }}
          />
          <div style={{ position: "absolute", left: 0, bottom: 0, width: "100%", height: 28, background: p.primary }} />

          {/* teks */}
          <div style={{ position: "absolute", left: 96, right: 96, bottom: 150 }}>
            <div
              style={{
                display: "inline-block",
                padding: "14px 30px",
                borderRadius: 999,
                background: p.primary,
                color: pillText,
                fontSize: 34,
                fontWeight: 600,
                marginBottom: 36,
              }}
            >
              {concept.conceptName}
            </div>
            <div
              style={{
                fontFamily: heading,
                fontWeight: boldWeight(concept.headingFont),
                fontSize: isCaps ? 170 : 128,
                lineHeight: 1,
                color: headingColor,
                letterSpacing: isCaps ? 2 : -2,
                textTransform: isCaps ? "uppercase" : undefined,
                overflowWrap: "anywhere",
              }}
            >
              {businessName}
            </div>
            <div style={{ fontSize: 50, lineHeight: 1.25, marginTop: 28, maxWidth: 820 }}>{concept.tagline}</div>
          </div>
        </PosterCanvas>
      )}
    </div>
  );
}
