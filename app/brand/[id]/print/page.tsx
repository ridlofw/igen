"use client";

// Halaman cetak (S5): dokumen guideline untuk A4. "Simpan sebagai PDF" memakai dialog cetak browser.
// PDF adalah format berbayar → paket Gratis melihat ajakan upgrade, bukan dokumen.
import { ArrowLeft, Lock, Printer } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { DemoAuthGate } from "@/components/auth/DemoAuthGate";
import { BrowserOnly, PageSkeleton } from "@/components/BrowserOnly";
import { GuidelineDocument } from "@/components/brand/GuidelineDocument";
import { NoBrand } from "@/components/brand/NoBrand";
import { buttonVariants } from "@/components/ui/button";
import { canExport } from "@/lib/credits";
import { useRupaStore } from "@/lib/store";

function PrintPage() {
  const { id } = useParams<{ id: string }>();
  const brand = useRupaStore((s) => s.brands[id]);
  const plan = useRupaStore((s) => s.plan);
  const [printing, setPrinting] = useState(false);
  if (!brand) return <NoBrand />;

  if (!canExport(plan, "pdf")) {
    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center" data-testid="print-locked">
        <Lock className="size-8 text-amber-600" aria-hidden />
        <h1 className="text-2xl font-bold">PDF Brand Guideline untuk paket berbayar</h1>
        <p className="text-muted-foreground">Paket Gratis bisa melihat guideline di layar dan mengunduh Ringkasan 1 halaman (PNG).</p>
        <div className="flex w-full flex-col gap-2 sm:flex-row">
          <Link href="/pricing" className={buttonVariants({ size: "lg", className: "h-12 flex-1 text-base" })}>
            Lihat paket
          </Link>
          <Link href={`/brand/${brand.id}/guideline`} className={buttonVariants({ size: "lg", variant: "outline", className: "h-12 flex-1 text-base" })}>
            Kembali
          </Link>
        </div>
      </div>
    );
  }

  async function print() {
    setPrinting(true);
    try {
      // Font brand tidak di-preload: tunggu sampai semua font dokumen siap sebelum dialog cetak dibuka.
      await document.fonts.ready;
      window.print();
    } finally {
      setPrinting(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-6 sm:py-8 print:max-w-none print:p-0">
      <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 print:hidden" data-testid="print-toolbar">
        <Link href={`/brand/${brand.id}/guideline`} className="inline-flex min-h-11 items-center gap-1 self-start text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden /> Kembali ke guideline
        </Link>
        <p className="text-sm">
          Klik tombol di bawah, lalu pilih <strong>Simpan sebagai PDF</strong> sebagai printer. Ukuran kertas A4. Centang <strong>Grafis latar belakang</strong> bila warna tidak muncul.
        </p>
        <button
          type="button"
          onClick={print}
          disabled={printing}
          className="inline-flex h-12 items-center justify-center gap-2 self-start rounded-xl bg-foreground px-5 text-base font-medium text-background hover:bg-foreground/85 disabled:opacity-60"
          data-testid="print-button"
        >
          <Printer className="size-5" aria-hidden /> {printing ? "Menyiapkan…" : "Cetak / Simpan sebagai PDF"}
        </button>
      </div>
      <GuidelineDocument brand={brand} print />
    </div>
  );
}

export default function PrintRoute() {
  return (
    <main className="flex flex-1 flex-col">
      <BrowserOnly fallback={<PageSkeleton />}>
        <DemoAuthGate>
          <PrintPage />
        </DemoAuthGate>
      </BrowserOnly>
    </main>
  );
}
