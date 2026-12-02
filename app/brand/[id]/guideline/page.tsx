"use client";

// Brand Guideline (S5): tampilan dokumen + menu Ekspor. Data dari store (localStorage) → hanya dirender di browser.
import { ArrowLeft, Printer } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { DemoAuthGate } from "@/components/auth/DemoAuthGate";
import { BrowserOnly, PageSkeleton } from "@/components/BrowserOnly";
import { ExportMenu } from "@/components/brand/ExportMenu";
import { GuidelineDocument } from "@/components/brand/GuidelineDocument";
import { NoBrand } from "@/components/brand/NoBrand";
import { SourceBanner } from "@/components/brand/SourceBanner";
import { canExport } from "@/lib/credits";
import { useRupaStore } from "@/lib/store";

function GuidelinePage() {
  const { id } = useParams<{ id: string }>();
  const brand = useRupaStore((s) => s.brands[id]);
  const plan = useRupaStore((s) => s.plan);
  if (!brand) return <NoBrand />;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-6 sm:py-8">
      <header className="flex flex-col gap-3">
        <Link href={`/brand/${brand.id}`} className="inline-flex min-h-11 items-center gap-1 self-start text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden /> Kembali ke editor
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold tracking-tight">Guideline & Ekspor</h1>
          <div className="flex items-center gap-2">
            <Link
              href={`/brand/${brand.id}/print`}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border bg-card px-4 text-sm font-medium hover:bg-muted"
              data-testid="print-link"
            >
              <Printer className="size-4" aria-hidden /> Cetak / PDF{!canExport(plan, "pdf") && " 🔒"}
            </Link>
            <ExportMenu brand={brand} />
          </div>
        </div>
      </header>
      <SourceBanner source={brand.source} />
      <GuidelineDocument brand={brand} />
    </div>
  );
}

export default function GuidelineRoute() {
  return (
    <main className="flex flex-1 flex-col">
      <BrowserOnly fallback={<PageSkeleton />}>
        <DemoAuthGate>
          <GuidelinePage />
        </DemoAuthGate>
      </BrowserOnly>
    </main>
  );
}
