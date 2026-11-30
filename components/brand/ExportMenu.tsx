"use client";

// Menu "Ekspor": mengecek paket (lib/credits.ts). Paket Gratis → dialog upgrade untuk format berbayar
// (kecuali Ringkasan PNG). Halaman /pricing lengkap = S10; di sini hanya tautan.
import { ChevronDown, Download, Lock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { canExport, EXPORT_FORMATS, EXPORT_LABEL, type ExportFormat } from "@/lib/credits";
import { buildTextExport, type TextExportFormat } from "@/lib/export";
import { useRupaStore, type StoredBrand } from "@/lib/store";
import { Modal } from "./Modal";
import { SummaryExport } from "./SummaryPoster";

export function downloadText(filename: string, mime: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ExportMenu({ brand }: { brand: StoredBrand }) {
  const router = useRouter();
  const plan = useRupaStore((s) => s.plan);
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState<"summary" | "upgrade" | null>(null);
  const [blocked, setBlocked] = useState<ExportFormat | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function choose(format: ExportFormat) {
    setOpen(false);
    if (!canExport(plan, format)) {
      setBlocked(format);
      setDialog("upgrade");
      return;
    }
    if (format === "summary_png") return setDialog("summary");
    if (format === "pdf") return router.push(`/brand/${brand.id}/print`);
    const f = buildTextExport(format as TextExportFormat, brand);
    downloadText(f.filename, f.mime, f.content);
  }

  return (
    <div ref={rootRef} className="relative" data-testid="export-menu">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-medium text-background hover:bg-foreground/85"
      >
        <Download className="size-4" aria-hidden /> Ekspor <ChevronDown className="size-4" aria-hidden />
      </button>
      {open && (
        <ul role="menu" className="absolute right-0 z-30 mt-2 flex w-72 flex-col max-sm:fixed max-sm:inset-x-4 max-sm:w-auto gap-0.5 rounded-2xl border bg-card p-1.5 shadow-lg">
          {EXPORT_FORMATS.map((f) => {
            const allowed = canExport(plan, f);
            return (
              <li key={f} role="none">
                <button
                  type="button"
                  role="menuitem"
                  data-format={f}
                  onClick={() => choose(f)}
                  className="flex min-h-12 w-full items-start gap-2 rounded-xl px-3 py-2 text-left hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm font-medium">{EXPORT_LABEL[f].label}</span>
                    <span className="text-xs text-muted-foreground">{EXPORT_LABEL[f].hint}</span>
                  </span>
                  {!allowed && (
                    <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900 ring-1 ring-amber-300">
                      <Lock className="size-3" aria-hidden /> Berbayar
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <Modal open={dialog === "summary"} onClose={() => setDialog(null)} title="Ringkasan 1 halaman">
        <SummaryExport brand={brand} />
      </Modal>

      <Modal open={dialog === "upgrade"} onClose={() => setDialog(null)} title="Format ini untuk paket berbayar">
        <p className="text-sm leading-relaxed">
          <strong>{blocked ? EXPORT_LABEL[blocked].label : "Format ini"}</strong> tersedia di paket Brand Kit Pro, Starter, dan Pro. Paket Gratis bisa mengunduh{" "}
          <strong>Ringkasan 1 halaman (PNG)</strong>, mengedit tanpa batas, dan mengimpor berkas .json kapan saja.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link href="/pricing" className="inline-flex h-12 flex-1 items-center justify-center rounded-xl bg-foreground px-4 text-base font-medium text-background hover:bg-foreground/85">
            Lihat paket
          </Link>
          <button type="button" onClick={() => setDialog(null)} className="inline-flex h-12 flex-1 items-center justify-center rounded-xl border px-4 text-base font-medium hover:bg-muted">
            Nanti saja
          </button>
        </div>
      </Modal>
    </div>
  );
}
