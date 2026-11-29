"use client";

// S1 — halaman uji ekspor poster PNG. Hapus di S11.
import { useEffect, useRef, useState } from "react";
import { PosterCanvas, POSTER_DIMENSIONS, type PosterSize } from "@/components/poster/PosterCanvas";
import { downloadDataUrl, posterToPng, type ExportPngOptions } from "@/components/poster/exportPng";
import { fontVar } from "@/lib/fonts";

const HEADING = fontVar("Playfair Display");
const BODY = fontVar("Lato");

declare global {
  interface Window {
    /** Hook uji otomatis (dipakai saat verifikasi S1). */
    __spikeExport?: (opts: ExportPngOptions) => Promise<string>;
  }
}

export default function SpikePage() {
  const posterRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<PosterSize>("feed");
  const [photo, setPhoto] = useState("/spike/produk-contoh.jpg");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ url: string; w: number; h: number; ms: number } | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    window.__spikeExport = (opts) => {
      if (!posterRef.current) throw new Error("poster belum siap");
      return posterToPng(posterRef.current, opts);
    };
    return () => {
      delete window.__spikeExport;
    };
  }, []);

  async function handleDownload() {
    if (!posterRef.current) return;
    setBusy(true);
    setError(null);
    try {
      const t0 = performance.now();
      const url = await posterToPng(posterRef.current, { size });
      const ms = Math.round(performance.now() - t0);
      const img = new Image();
      img.src = url;
      await img.decode();
      setResult({ url, w: img.naturalWidth, h: img.naturalHeight, ms });
      downloadDataUrl(url, `rupa-spike-${size}.png`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(String(reader.result));
    reader.readAsDataURL(file);
  }

  const isStory = size === "story";
  const { width, height } = POSTER_DIMENSIONS[size];

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <header>
        <h1 className="text-2xl font-semibold">Spike: ekspor poster ke PNG</h1>
        <p className="text-sm text-muted-foreground">
          Halaman uji S1. Poster asli {width}×{height} px, ditampilkan mengecil. Heading memakai
          Playfair Display, isi memakai Lato.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex overflow-hidden rounded-md border">
          {(["feed", "story"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSize(s)}
              className={`px-4 py-2 text-sm ${size === s ? "bg-foreground text-background" : ""}`}
            >
              {s === "feed" ? "Feed 1:1" : "Story 9:16"}
            </button>
          ))}
        </div>
        <label className="cursor-pointer rounded-md border px-4 py-2 text-sm">
          Ganti foto produk
          <input type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
        </label>
        <button
          type="button"
          onClick={handleDownload}
          disabled={busy}
          className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-50"
        >
          {busy ? "Menyiapkan…" : "Unduh PNG"}
        </button>
      </div>

      {error && <p className="text-sm text-red-600">Gagal: {error}</p>}

      <div className="flex flex-wrap items-start gap-8">
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium">Poster (DOM)</h2>
          <PosterCanvas
            ref={posterRef}
            size={size}
            displayWidth={isStory ? 270 : 400}
            className="rounded-lg shadow-md"
            style={{ background: "#3B2A20", color: "#FBF4EA", fontFamily: BODY }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                padding: 80,
                display: "flex",
                flexDirection: "column",
                gap: isStory ? 56 : 32,
                justifyContent: isStory ? "center" : "flex-start",
              }}
            >
              <p style={{ fontSize: 34, letterSpacing: 8, textTransform: "uppercase", margin: 0 }}>
                Kopi Senja · Yogyakarta
              </p>
              <h2
                style={{
                  fontFamily: HEADING,
                  fontWeight: 700,
                  fontSize: isStory ? 150 : 120,
                  lineHeight: 1.02,
                  margin: 0,
                }}
              >
                Senja Lebih Hangat <span style={{ fontWeight: 400, color: "#F2B66D" }}>Bersama Kopi</span>
              </h2>
              {/* eslint-disable-next-line @next/next/no-img-element -- <img> biasa supaya html-to-image bisa menyalin gambar */}
              <img
                src={photo}
                alt="Foto produk"
                style={{
                  width: isStory ? 720 : 420,
                  height: isStory ? 720 : 420,
                  objectFit: "cover",
                  borderRadius: 32,
                  alignSelf: isStory ? "center" : "flex-end",
                  position: isStory ? "static" : "absolute",
                  right: 80,
                  bottom: 80,
                }}
              />
              <p style={{ fontSize: 40, lineHeight: 1.4, margin: 0, maxWidth: isStory ? 920 : 480 }}>
                Es kopi susu gula aren, diseduh dari biji lokal Temanggung. Rasa manis yang pas untuk
                menemani sore.
              </p>
              <span
                style={{
                  alignSelf: "flex-start",
                  background: "#F2B66D",
                  color: "#3B2A20",
                  fontWeight: 700,
                  fontSize: 40,
                  padding: "20px 44px",
                  borderRadius: 999,
                }}
              >
                Pesan sekarang
              </span>
            </div>
          </PosterCanvas>
        </section>

        {result && (
          <section className="flex flex-col gap-2">
            <h2 className="text-sm font-medium">
              Hasil PNG: {result.w}×{result.h} px · {result.ms} ms
            </h2>
            {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau data URL */}
            <img
              src={result.url}
              alt="Hasil PNG"
              style={{ width: isStory ? 270 : 400 }}
              className="rounded-lg border"
            />
          </section>
        )}
      </div>
    </main>
  );
}
