// Baca berkas gambar dari input file → data URL (hanya di memori halaman, TIDAK ke localStorage: kuota ±5 MB).
// Gambar besar diperkecil lewat canvas supaya ekspor PNG tetap cepat. Logo tetap PNG agar transparansi terjaga.
export const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

export class ImageError extends Error {}

export async function readImageFile(file: File, opts: { maxDim: number; keepAlpha?: boolean }): Promise<string> {
  if (!file.type.startsWith("image/")) throw new ImageError("Berkas harus berupa gambar (JPG, PNG, atau WebP).");
  if (file.size > MAX_IMAGE_BYTES) throw new ImageError("Gambar terlalu besar (maksimal 12 MB).");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
    } catch {
      throw new ImageError("Gambar tidak bisa dibaca. Coba berkas lain.");
    }
    const scale = Math.min(1, opts.maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new ImageError("Browser tidak bisa memproses gambar ini.");
    if (!opts.keepAlpha) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(img, 0, 0, w, h);
    return opts.keepAlpha ? canvas.toDataURL("image/png") : canvas.toDataURL("image/jpeg", 0.9);
  } finally {
    URL.revokeObjectURL(url);
  }
}
