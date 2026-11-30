"use client";

// Langkah 6: unggah logo (warna diekstrak colorthief di browser) / color picker / lewati.
// Gambar logo TIDAK disimpan (hanya warna hex), supaya localStorage tidak membengkak.
import { ImageUp, Pipette, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { hexToOklch, normalizeHex } from "@/lib/color";

export function ColorStep({ value, onChange }: { value: string | null; onChange: (hex: string | null) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [swatches, setSwatches] = useState<string[]>([]);
  const [status, setStatus] = useState<"idle" | "reading" | "error">("idle");

  useEffect(() => () => void (logoUrl && URL.revokeObjectURL(logoUrl)), [logoUrl]);

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setStatus("error");
      return;
    }
    setStatus("reading");
    const url = URL.createObjectURL(file);
    setLogoUrl(url);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const { getPalette } = await import("colorthief");
      const palette = (await getPalette(img, { colorCount: 6 })) ?? [];
      const hexes = [...new Set(palette.map((c) => normalizeHex(c.hex())))];
      if (!hexes.length) throw new Error("kosong");
      // Pilihan awal: warna dominan pertama yang benar-benar berwarna (bukan putih/hitam/abu latar logo);
      // jika semua netral, ambil yang chroma-nya tertinggi.
      const isColorful = (h: string) => {
        const { l, c } = hexToOklch(h);
        return c >= 0.05 && l >= 0.2 && l <= 0.92;
      };
      const best = hexes.find(isColorful) ?? [...hexes].sort((a, b) => hexToOklch(b).c - hexToOklch(a).c)[0];
      setSwatches(hexes);
      onChange(best);
      setStatus("idle");
    } catch {
      setSwatches([]);
      setStatus("error");
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Unggah logo */}
      <div className="rounded-2xl border-2 border-dashed border-border bg-card p-4">
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className="sr-only"
          id="logo-upload"
          onChange={(e) => {
            void onFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <div className="flex items-center gap-4">
          <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-muted">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="Logo yang diunggah" className="size-full object-contain" />
            ) : (
              <ImageUp className="size-8 text-muted-foreground" aria-hidden />
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <label
              htmlFor="logo-upload"
              className="inline-flex min-h-11 cursor-pointer items-center justify-center self-start rounded-xl bg-foreground px-4 text-sm font-semibold text-background hover:bg-foreground/85"
            >
              {logoUrl ? "Ganti logo" : "Unggah logo"}
            </label>
            <p className="text-xs text-muted-foreground">
              {status === "reading"
                ? "Mengambil warna dari logo…"
                : status === "error"
                  ? "Gambar tidak bisa dibaca. Coba file PNG atau JPG lain."
                  : "PNG/JPG. Logo hanya dibaca di perangkatmu, tidak diunggah ke server."}
            </p>
          </div>
        </div>

        {swatches.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-sm font-medium">Warna dari logomu — ketuk untuk memilih warna utama:</p>
            <div className="flex flex-wrap gap-2">
              {swatches.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onChange(hex)}
                  aria-pressed={value === hex}
                  aria-label={`Pilih warna ${hex}`}
                  className={`size-11 rounded-xl border-2 transition-transform outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${
                    value === hex ? "scale-110 border-foreground" : "border-black/10"
                  }`}
                  style={{ background: hex }}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Color picker */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4">
        <Pipette className="size-5 text-muted-foreground" aria-hidden />
        <label htmlFor="color-picker" className="text-sm font-semibold">
          Atau pilih warna sendiri
        </label>
        <input
          id="color-picker"
          type="color"
          value={value ?? "#9a5b34"}
          onChange={(e) => onChange(normalizeHex(e.target.value))}
          className="ml-auto h-11 w-16 cursor-pointer rounded-lg border bg-transparent p-1"
        />
      </div>

      {/* Ringkasan pilihan */}
      <div className="flex min-h-11 items-center gap-3 text-sm">
        {value ? (
          <>
            <span className="size-8 rounded-lg border border-black/10" style={{ background: value }} />
            <span>
              Warna utama: <strong className="font-mono">{value.toUpperCase()}</strong>
            </span>
            <button
              type="button"
              onClick={() => onChange(null)}
              className="ml-auto inline-flex min-h-11 items-center gap-1 rounded-lg px-3 text-muted-foreground hover:bg-muted"
            >
              <X className="size-4" aria-hidden /> Hapus
            </button>
          </>
        ) : (
          <span className="text-muted-foreground">Belum ada warna dipilih — AI akan menyarankan warna untukmu.</span>
        )}
      </div>
    </div>
  );
}
