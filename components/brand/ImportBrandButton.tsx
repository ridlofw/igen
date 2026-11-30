"use client";

// Impor Brand Kit dari berkas .json hasil ekspor RUPA. Selalu gratis, di paket apa pun (Bagian 1.2).
// Berkas dibaca & divalidasi di browser (importBrandFromJson); jika rusak, data yang ada tidak berubah.
import { Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { importBrandFromJson } from "@/lib/export";
import { useRupaStore } from "@/lib/store";

export function ImportBrandButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  const importBrand = useRupaStore((s) => s.importBrand);
  const inputId = useId();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      if (file.size > 5 * 1024 * 1024) {
        setError("Berkas terlalu besar untuk berkas Brand Kit RUPA (maksimal 5 MB).");
        return;
      }
      const result = importBrandFromJson(await file.text());
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push(`/brand/${importBrand(result.brand)}`);
    } catch {
      setError("Berkas tidak bisa dibaca. Coba pilih file lain.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <label
        htmlFor={inputId}
        className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 self-start rounded-lg px-2 text-sm font-medium text-foreground hover:bg-muted focus-within:ring-3 focus-within:ring-ring/50"
      >
        <Upload className="size-4" aria-hidden /> {busy ? "Membaca berkas…" : "Impor Brand Kit (.json)"}
        <input
          id={inputId}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            void onFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      {error && (
        <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          {error}
        </p>
      )}
    </div>
  );
}
