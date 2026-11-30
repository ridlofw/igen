"use client";

// Template Produk (S8): foto produk besar di atas (full-bleed), teks di panel datar warna netral di bawahnya.
// TIDAK ada teks di atas foto (kontras terhadap foto tidak bisa dijamin). Logo/wordmark berada di dalam tile solid.
// Tanpa foto: latar grafis dari palet.
import { POSTER_W, posterLayout } from "@/lib/poster";
import { PosterCanvas } from "./PosterCanvas";
import { CtaBadge, Frame, Mark, PosterText, Watermark, usePosterTheme, type PosterProps } from "./shared";

export function PosterProduct(props: PosterProps) {
  const { brand, palette, size, headline, subtext, cta, productImage, logo, watermark, displayWidth, ref, onChange, onOverflow } = props;
  const { colors, caps, heading, body, headingWeight, headingBoost } = usePosterTheme("product", props);
  const story = size === "story";
  const base = posterLayout(size, watermark);
  const photoH = story ? 980 : 480;
  // Frame teks dimulai di bawah foto; batas bawah sama dengan tata letak dasar (zona aman + watermark).
  const textTop = photoH + (story ? 44 : 30);
  const bottom = base.height - (base.frame.top + base.frame.height);
  const layout = { ...base, frame: { left: base.frame.left, top: textTop, width: base.frame.width, height: base.height - textTop - bottom } };
  const w = layout.frame.width;

  return (
    <PosterCanvas size={size} displayWidth={displayWidth} ref={ref} style={{ background: colors.bg, fontFamily: body, color: colors.body }}>
      {/* foto produk */}
      <div style={{ position: "absolute", left: 0, top: 0, width: POSTER_W, height: photoH, overflow: "hidden", background: palette.secondary }}>
        {productImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={productImage} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          <>
            <div style={{ position: "absolute", right: -120, top: -140, width: story ? 760 : 560, height: story ? 760 : 560, borderRadius: "50%", background: palette.accent }} />
            <div style={{ position: "absolute", left: -100, bottom: -160, width: story ? 640 : 460, height: story ? 640 : 460, borderRadius: "50%", background: palette.neutralLight, opacity: 0.9 }} />
            <div style={{ position: "absolute", left: "44%", top: "42%", width: story ? 220 : 160, height: story ? 220 : 160, borderRadius: "50%", background: palette.primary, opacity: 0.85 }} />
          </>
        )}
        <div style={{ position: "absolute", left: 0, bottom: 0, width: "100%", height: 14, background: palette.primary }} />
        {/* logo/wordmark di dalam tile solid (kontras terjamin, bukan teks langsung di atas foto) */}
        <div
          style={{
            position: "absolute",
            left: base.frame.left,
            top: story ? 200 : 56,
            background: palette.neutralLight,
            borderRadius: 18,
            padding: "10px 26px",
            maxWidth: w * 0.75,
            boxSizing: "border-box",
          }}
        >
          <Mark brand={brand} logo={logo} color={colors.headline} maxWidth={w * 0.75 - 52} height={story ? 72 : 56} onOverflow={onOverflow} />
        </div>
      </div>

      <Frame layout={layout}>
        <PosterText
          value={headline}
          field="headline"
          label="Headline poster"
          area={{ mode: "box", width: w, height: story ? 300 : 170, vAlign: "top" }}
          maxFont={Math.round((story ? 130 : 88) * headingBoost)}
          minFont={40}
          lineHeight={caps ? 1 : 1.05}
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
        <div style={{ height: story ? 20 : 12, flexShrink: 0 }} />
        <PosterText
          value={subtext}
          field="subtext"
          label="Subteks poster"
          area={{ mode: "box", width: w, height: story ? 150 : 76 }}
          maxFont={story ? 46 : 34}
          minFont={22}
          lineHeight={1.25}
          onChange={onChange}
          onOverflow={onOverflow}
          style={{ fontFamily: body, fontWeight: 400, color: colors.body }}
        />
        <div style={{ flex: 1, minHeight: 10 }} />
        <CtaBadge text={cta} colors={colors} body={body} maxWidth={w} fontSize={story ? 46 : 34} onChange={onChange} onOverflow={onOverflow} />
      </Frame>
      {watermark && <Watermark />}
    </PosterCanvas>
  );
}
