"use client";

// Halaman editor Brand Kit — SEMENTARA (S3): hanya konfirmasi Brand Kit tersimpan. Editor dibuat di S4.
import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { BrowserOnly, PageSkeleton } from "@/components/BrowserOnly";
import { SourceBanner } from "@/components/brand/SourceBanner";
import { buttonVariants } from "@/components/ui/button";
import { useRupaStore } from "@/lib/store";

function BrandPlaceholder() {
  const { id } = useParams<{ id: string }>();
  const brand = useRupaStore((s) => s.brands[id]);

  if (!brand) {
    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Brand tidak ditemukan</h1>
        <p className="text-muted-foreground">Data brand disimpan di browser ini. Mungkin dibuat di perangkat atau browser lain.</p>
        <Link href="/wizard" className={buttonVariants({ size: "lg", className: "h-12 px-5 text-base" })}>
          Buat Brand Kit baru
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-10">
      <SourceBanner source={brand.source} />
      <div className="flex flex-col items-start gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-800">
          <CircleCheck className="size-4" aria-hidden /> Brand Kit tersimpan
        </span>
        <h1 className="text-3xl font-bold tracking-tight">{brand.name}</h1>
        <p className="text-muted-foreground">
          Konsep “{brand.concept.conceptName}” · {brand.kit.mood}
        </p>
      </div>
      <div className="flex gap-1.5" aria-label="Palet warna">
        {Object.values(brand.kit.visual.palette).map((hex, i) => (
          <span key={i} className="h-12 flex-1 rounded-lg border border-black/10" style={{ background: hex }} title={hex} />
        ))}
      </div>
      <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
        Halaman untuk mengedit Brand Kit sedang disiapkan.
      </p>
      <Link href="/concepts" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
        ← Kembali ke pilihan konsep
      </Link>
    </div>
  );
}

export default function BrandPage() {
  return (
    <main className="flex flex-1 flex-col">
      <BrowserOnly fallback={<PageSkeleton />}>
        <BrandPlaceholder />
      </BrowserOnly>
    </main>
  );
}
