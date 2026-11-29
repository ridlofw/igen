import type { CSSProperties, ReactNode, Ref } from "react";

export type PosterSize = "feed" | "story";

/** Ukuran asli poster dalam piksel (Instagram feed 1:1, story 9:16). */
export const POSTER_DIMENSIONS: Record<PosterSize, { width: number; height: number }> = {
  feed: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
};

interface PosterCanvasProps {
  size: PosterSize;
  /** Lebar tampilan di layar (px). Poster asli tetap 1080 px, hanya diperkecil dengan transform. */
  displayWidth?: number;
  /** Ref ke node poster ukuran ASLI — node inilah yang diekspor ke PNG. */
  ref?: Ref<HTMLDivElement>;
  /** Style untuk node poster asli (latar, warna teks, font default, dll). */
  style?: CSSProperties;
  className?: string;
  children?: ReactNode;
}

/**
 * Kanvas poster: node asli berukuran 1080×1080 / 1080×1920, ditampilkan mengecil memakai
 * transform: scale() pada pembungkus. Transform TIDAK dipasang di node asli, jadi ekspor PNG
 * (components/poster/exportPng.ts) mendapat node ukuran penuh tanpa skala.
 */
export function PosterCanvas({
  size,
  displayWidth = 360,
  ref,
  style,
  className,
  children,
}: PosterCanvasProps) {
  const { width, height } = POSTER_DIMENSIONS[size];
  const scale = displayWidth / width;

  return (
    <div
      className={className}
      style={{
        width: width * scale,
        height: height * scale,
        overflow: "hidden",
        flexShrink: 0,
      }}
    >
      <div
        style={{
          width,
          height,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      >
        <div
          ref={ref}
          data-poster-size={size}
          style={{
            position: "relative",
            width,
            height,
            overflow: "hidden",
            ...style,
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
