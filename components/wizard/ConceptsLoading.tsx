"use client";

// Loading 10–20 detik saat AI meracik 3 konsep: pesan bergilir + progres yang melambat mendekati 95%.
import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

const MESSAGES = [
  "Membaca jawabanmu…",
  "Mengenal pembeli utamamu…",
  "Mencari 3 arah brand yang berbeda…",
  "Meracik palet warna…",
  "Memadukan huruf judul dan isi…",
  "Menulis tagline…",
  "Merapikan hasil…",
];

export function ConceptsLoading({ businessName, onCancel }: { businessName: string; onCancel: () => void }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const t = setInterval(() => setElapsed(Date.now() - start), 200);
    return () => clearInterval(t);
  }, []);

  // Kurva asimtotik: ±60% di 10 dtk, ±85% di 20 dtk, tidak pernah 100% sebelum selesai.
  const pct = Math.min(95, 100 * (1 - Math.exp(-elapsed / 10_000)));
  const msg = MESSAGES[Math.min(MESSAGES.length - 1, Math.floor(elapsed / 2600))];

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-8 px-4 py-12 text-center">
      <div className="relative flex size-20 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-amber-300/40" />
        <span className="relative flex size-16 items-center justify-center rounded-full bg-foreground text-background">
          <Sparkles className="size-7 animate-pulse" aria-hidden />
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Menyiapkan 3 konsep untuk <span className="break-words">{businessName || "brand-mu"}</span>
        </h1>
        <p className="text-muted-foreground" aria-live="polite">
          {msg}
        </p>
      </div>

      <div className="w-full max-w-md">
        <div
          className="h-2.5 w-full overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pct)}
        >
          <div className="h-full rounded-full bg-foreground transition-[width] duration-200" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Biasanya 10–20 detik. Jangan tutup halaman ini.</p>
      </div>

      {/* Kartu bayangan */}
      <div className="grid w-full grid-cols-3 gap-3" aria-hidden>
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-col gap-2 rounded-xl border bg-card p-3" style={{ animationDelay: `${i * 150}ms` }}>
            <div className="aspect-square w-full animate-pulse rounded-lg bg-muted" style={{ animationDelay: `${i * 200}ms` }} />
            <div className="flex gap-1">
              {[0, 1, 2, 3, 4].map((j) => (
                <div key={j} className="h-3 flex-1 animate-pulse rounded bg-muted" style={{ animationDelay: `${(i + j) * 120}ms` }} />
              ))}
            </div>
          </div>
        ))}
      </div>

      <button type="button" onClick={onCancel} className="min-h-11 rounded-lg px-4 text-sm text-muted-foreground hover:bg-muted">
        Batal
      </button>
    </div>
  );
}
