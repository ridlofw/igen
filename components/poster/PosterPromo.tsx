"use client";

// Template Promo (S8): latar warna utama brand, media di tengah (foto produk atau grafis palet), headline besar, tombol CTA accent.
// Semua teks berada di atas latar datar warna utama (kontras dijaga posterColors); dekorasi hanya di area media.
import { PosterCanvas } from "./PosterCanvas";
import { CtaBadge, Frame, Mark, PosterText, Watermark, usePosterTheme, type PosterProps } from "./shared";

export function PosterPromo(props: PosterProps) {
  const { brand, palette, size, headline, subtext, cta, productImage, logo, watermark, displayWidth, ref, onChange, onOverflow } = props;
  const { colors, layout, caps, heading, body, headingWeight, headingBoost } = usePosterTheme("promo", props);
  const story = size === "story";
  const w = layout.frame.width;
  const gap = story ? 40 : 24;

  return (
    <PosterCanvas size={size} displayWidth={displayWidth} ref={ref} style={{ background: colors.bg, fontFamily: body, color: colors.body }}>
      <Frame layout={layout}>
        {/* logo / wordmark (logo di atas tile terang supaya tetap terbaca di latar warna) */}
        {logo ? (
          <div style={{ alignSelf: "flex-start", background: palette.neutralLight, borderRadius: 18, padding: "10px 22px", flexShrink: 0 }}>
            <Mark brand={brand} logo={logo} color={colors.headline} maxWidth={w * 0.5} height={64} onOverflow={onOverflow} />
          </div>
        ) : (
          <Mark brand={brand} color={colors.headline} maxWidth={w * 0.7} height={story ? 76 : 64} onOverflow={onOverflow} />
        )}

        {/* media: foto produk atau grafis dari palet */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            marginTop: gap,
            marginBottom: gap,
            borderRadius: 36,
            overflow: "hidden",
            position: "relative",
            background: palette.secondary,
          }}
        >
          {productImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={productImage} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            <>
              <div style={{ position: "absolute", right: -90, top: -120, width: 520, height: 520, borderRadius: "50%", background: palette.accent }} />
              <div style={{ position: "absolute", left: 60, bottom: -150, width: 400, height: 400, borderRadius: "50%", background: palette.neutralLight, opacity: 0.9 }} />
              <div style={{ position: "absolute", left: "42%", top: "30%", width: 150, height: 150, borderRadius: "50%", background: palette.primary, opacity: 0.85 }} />
            </>
          )}
        </div>

        <PosterText
          value={headline}
          field="headline"
          label="Headline poster"
          area={{ mode: "box", width: w, height: story ? 420 : 250, vAlign: "bottom" }}
          maxFont={Math.round((story ? 170 : 124) * headingBoost)}
          minFont={44}
          lineHeight={caps ? 1 : 1.05}
          onChange={onChange}
          onOverflow={onOverflow}
          style={{
            fontFamily: heading,
            fontWeight: headingWeight,
            color: colors.headline,
            textTransform: caps ? "uppercase" : undefined,
            letterSpacing: caps ? 2 : -1.5,
          }}
        />
        <div style={{ height: 14, flexShrink: 0 }} />
        <PosterText
          value={subtext}
          field="subtext"
          label="Subteks poster"
          area={{ mode: "box", width: w, height: story ? 170 : 100 }}
          maxFont={story ? 54 : 42}
          minFont={24}
          lineHeight={1.25}
          onChange={onChange}
          onOverflow={onOverflow}
          style={{ fontFamily: body, fontWeight: 400, color: colors.body }}
        />
        <div style={{ height: gap, flexShrink: 0 }} />
        <CtaBadge text={cta} colors={colors} body={body} maxWidth={w} fontSize={story ? 50 : 42} onChange={onChange} onOverflow={onOverflow} />
      </Frame>
      {watermark && <Watermark />}
    </PosterCanvas>
  );
}
