"use client";

// Wadah daftar Brand Kit tersimpan (A2): buka editor, guideline, pintasan ke Studio Konten, jadikan aktif, impor, atau hapus.
import { CheckCircle2, FileText, Film, Image as ImageIcon, Layers, Lightbulb, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { TryExampleButton } from "@/components/billing/TryExampleButton";
import { ImportBrandButton } from "@/components/brand/ImportBrandButton";
import { buttonVariants } from "@/components/ui/button";
import { PALETTE_ROLES } from "@/lib/schemas";
import { useRupaStore } from "@/lib/store";

const secondaryBtn =
  "inline-flex h-11 items-center justify-center gap-2 rounded-lg border bg-background px-4 text-sm font-medium hover:bg-muted disabled:opacity-60";

export function BrandsHub() {
  const brands = useRupaStore((s) => s.brands);
  const activeBrandId = useRupaStore((s) => s.activeBrandId);
  const setActiveBrand = useRupaStore((s) => s.setActiveBrand);
  const deleteBrand = useRupaStore((s) => s.deleteBrand);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const list = useMemo(
    () => Object.values(brands).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [brands],
  );
  const currentActiveId = (activeBrandId && brands[activeBrandId] ? activeBrandId : list[0]?.id) ?? null;

  if (list.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center gap-5 px-4 py-16 text-center" data-testid="brands-empty">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-muted">
          <Layers className="size-7 text-foreground" aria-hidden />
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Belum ada Brand Kit</h1>
          <p className="text-sm text-muted-foreground">
            Buat Brand Kit pertamamu lewat 10 pertanyaan singkat, coba contoh Kopi Senja, atau impor berkas cadangan `.json`.
          </p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link href="/wizard" className={buttonVariants({ size: "lg", className: "h-12 px-5 text-base" })} data-testid="brands-create-first">
            <Plus className="size-4" aria-hidden /> Buat Brand Kit Baru
          </Link>
          <TryExampleButton className={secondaryBtn + " h-12 px-5 text-base"} />
        </div>
        <ImportBrandButton />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:py-10" data-testid="brands-hub">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Brand Kit Saya</h1>
          <p className="text-sm text-muted-foreground">
            {list.length} Brand Kit tersimpan di browser ini. Pilih brand untuk mengedit identitas atau langsung membuat konten.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ImportBrandButton />
          <Link href="/wizard" className={buttonVariants({ className: "h-11 gap-1.5 px-4" })} data-testid="brands-create">
            <Plus className="size-4" aria-hidden /> Buat Brand Kit Baru
          </Link>
        </div>
      </header>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {list.map((b) => {
          const isActive = b.id === currentActiveId;
          const isConfirming = confirmDeleteId === b.id;
          return (
            <article
              key={b.id}
              className={`flex flex-col gap-4 rounded-2xl border bg-card p-5 transition-colors ${isActive ? "border-foreground ring-1 ring-foreground" : ""}`}
              data-testid={`brand-card-${b.id}`}
            >
              {/* Strip palet 5 warna */}
              <div className="flex h-3 w-full overflow-hidden rounded-full border" aria-label={`Palet warna ${b.name}`}>
                {PALETTE_ROLES.map((role) => (
                  <span key={role} className="flex-1" style={{ backgroundColor: b.kit.visual.palette[role] }} />
                ))}
              </div>

              {/* Info utama */}
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-lg font-bold">{b.name}</h2>
                  {isActive && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-foreground px-2 py-0.5 text-xs font-medium text-background" data-testid="brand-active-badge">
                      <CheckCircle2 className="size-3" aria-hidden /> Aktif
                    </span>
                  )}
                  {b.source !== "live" && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">Contoh</span>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  Konsep “{b.concept.conceptName}” · {b.kit.mood}
                </p>
                <p className="text-xs text-muted-foreground">
                  Font: {b.kit.visual.headingFont} &amp; {b.kit.visual.bodyFont} · {b.versions.length} versi · Diubah{" "}
                  {new Date(b.updatedAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                </p>
              </div>

              {/* Aksi Brand Kit */}
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/brand/${b.id}`}
                  onClick={() => setActiveBrand(b.id)}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-foreground px-3 text-sm font-medium text-background hover:bg-foreground/85"
                >
                  <Pencil className="size-4" aria-hidden /> Buka Editor
                </Link>
                <Link
                  href={`/brand/${b.id}/guideline`}
                  onClick={() => setActiveBrand(b.id)}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-sm font-medium hover:bg-muted"
                >
                  <FileText className="size-4" aria-hidden /> Guideline
                </Link>
              </div>

              {/* Pintasan Studio Konten */}
              <div className="flex flex-col gap-2 border-t pt-3">
                <span className="text-xs font-semibold text-muted-foreground">Buat konten untuk brand ini</span>
                <div className="flex flex-wrap gap-1.5">
                  <Link
                    href="/studio/ideas"
                    onClick={() => setActiveBrand(b.id)}
                    className="inline-flex h-9 items-center gap-1 rounded-full border bg-muted/30 px-3 text-xs font-medium hover:bg-muted"
                  >
                    <Lightbulb className="size-3.5" aria-hidden /> Ide &amp; Caption
                  </Link>
                  <Link
                    href="/studio/poster"
                    onClick={() => setActiveBrand(b.id)}
                    className="inline-flex h-9 items-center gap-1 rounded-full border bg-muted/30 px-3 text-xs font-medium hover:bg-muted"
                  >
                    <ImageIcon className="size-3.5" aria-hidden /> Poster
                  </Link>
                  <Link
                    href="/studio/video"
                    onClick={() => setActiveBrand(b.id)}
                    className="inline-flex h-9 items-center gap-1 rounded-full border bg-muted/30 px-3 text-xs font-medium hover:bg-muted"
                  >
                    <Film className="size-3.5" aria-hidden /> Naskah Video
                  </Link>
                </div>
              </div>

              {/* Kelola aktif / hapus */}
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs">
                {!isActive ? (
                  <button
                    type="button"
                    onClick={() => setActiveBrand(b.id)}
                    className="font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
                  >
                    Jadikan brand aktif
                  </button>
                ) : (
                  <span className="text-muted-foreground">Sedang dipakai di Studio</span>
                )}

                {!isConfirming ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(b.id)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-muted-foreground hover:bg-rose-50 hover:text-rose-700"
                    data-testid={`delete-brand-${b.id}`}
                  >
                    <Trash2 className="size-3.5" aria-hidden /> Hapus
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        deleteBrand(b.id);
                        setConfirmDeleteId(null);
                      }}
                      className="rounded-md bg-rose-600 px-2.5 py-1 font-medium text-white hover:bg-rose-700"
                      data-testid={`confirm-delete-${b.id}`}
                    >
                      Ya, hapus
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-md border px-2 py-1 text-muted-foreground hover:bg-muted"
                    >
                      Batal
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
