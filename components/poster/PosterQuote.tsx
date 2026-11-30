"use client";

// Template Kutipan (S8): latar netral terang, tanda kutip besar, kalimat pendek dalam font judul, garis aksen, tombol CTA.
// Foto produk (opsional) tampil sebagai lingkaran kecil di samping tombol.
import { contrastRatio } from "@/lib/color";
import { PosterCanvas } from "./PosterCanvas";
import { CtaBadge, Frame, Mark, PosterText, Watermark, usePosterTheme, type PosterProps } from "./shared";

/** Tanda kutip dua, digambar sebagai SVG (tidak bergantung pada glyph font). */
function QuoteMark({ color, height }: { color: string; height: number }) {
  return (
    <svg viewBox="0 0 100 80" height={height} width={(height * 100) / 80} aria-hidden style={{ display: "block", flexShrink: 0 }}>
      <path d="M0 80V48C0 20 14 4 40 0l4 14C30 18 24 26 24 38h20v42H0zM56 80V48C56 20 70 4 96 0l4 14c-14 4-20 12-20 24h20v42H56z" fill={color} />
    </svg>
  );
}

export function PosterQuote(props: PosterProps) {
  const { brand, palette, size, headline, subtext, cta, productImage, logo, watermark, displayWidth, ref, onChange, onOverflow } = props;
  const { colors, layout, caps, heading, body, headingWeight, headingBoost } = usePosterTheme("quote", props);
  const story = size === "story";
  const w = layout.frame.width;
  const avatar = story ? 210 : 150;
  // Tanda kutip dekoratif: accent bila cukup terlihat di atas latar, kalau tidak warna utama.
  const quoteColor = contrastRatio(palette.accent, colors.bg) >= 1.8 ? palette.accent : palette.primary;

  return (
    <PosterCanvas size={size} displayWidth={displayWidth} ref={ref} style={{ background: colors.bg, fontFamily: body, color: colors.body }}>
      {/* pita warna tipis di tepi atas (dekorasi di luar area teks) */}
      <div style={{ position: "absolute", left: 0, top: 0, width: "100%", height: 28, background: palette.primary }} />
      <Frame layout={layout}>
        {logo ? (
          <Mark brand={brand} logo={logo} color={colors.headline} maxWidth={w * 0.5} height={64} onOverflow={onOverflow} />
        ) : (
          <Mark brand={brand} color={colors.headline} maxWidth={w * 0.7} height={story ? 76 : 64} onOverflow={onOverflow} />
        )}

        <div style={{ height: story ? 90 : 26, flexShrink: 0 }} />
        <QuoteMark color={quoteColor} height={story ? 130 : 84} />
        <div style={{ height: story ? 36 : 20, flexShrink: 0 }} />

        <PosterText
          value={headline}
          field="headline"
          label="Headline poster"
          area={{ mode: "box", width: w, height: story ? 640 : 270, vAlign: "top" }}
          maxFont={Math.round((story ? 150 : 108) * headingBoost)}
          minFont={44}
          lineHeight={caps ? 1 : 1.1}
          onChange={onChange}
          onOverflow={onOverflow}
          style={{
            fontFamily: heading,
            fontWeight: headingWeight,
            color: colors.headline,
            textTransform: caps ? "uppercase" : undefined,
            letterSpacing: caps ? 2 : -1,
          }}
        />

        <div style={{ width: 120, height: 8, borderRadius: 4, background: palette.primary, margin: `${story ? 34 : 18}px 0`, flexShrink: 0 }} />

        <PosterText
          value={subtext}
          field="subtext"
          label="Subteks poster"
          area={{ mode: "box", width: w, height: story ? 190 : 96 }}
          maxFont={story ? 52 : 40}
          minFont={24}
          lineHeight={1.25}
          onChange={onChange}
          onOverflow={onOverflow}
          style={{ fontFamily: body, fontWeight: 400, color: colors.body }}
        />

        <div style={{ flex: 1, minHeight: 12 }} />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24, flexShrink: 0 }}>
          <CtaBadge text={cta} colors={colors} body={body} maxWidth={productImage ? w - avatar - 40 : w} fontSize={story ? 48 : 40} onChange={onChange} onOverflow={onOverflow} />
          {productImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={productImage} alt="" style={{ width: avatar, height: avatar, borderRadius: "50%", objectFit: "cover", border: `6px solid ${palette.primary}`, boxSizing: "border-box", flexShrink: 0 }} />
          )}
        </div>
      </Frame>
      {watermark && <Watermark />}
    </PosterCanvas>
  );
}
