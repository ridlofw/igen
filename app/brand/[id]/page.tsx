"use client";

// Editor Brand Kit (S4). Data dari store (localStorage) → dirender hanya di browser.
import Link from "next/link";
import { useParams } from "next/navigation";
import { BrandEditor } from "@/components/brand/BrandEditor";
import { BrowserOnly, PageSkeleton } from "@/components/BrowserOnly";
import { buttonVariants } from "@/components/ui/button";
import { useRupaStore } from "@/lib/store";

function BrandEditorPage() {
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
  return <BrandEditor brand={brand} />;
}

export default function BrandPage() {
  return (
    <main className="flex flex-1 flex-col">
      <BrowserOnly fallback={<PageSkeleton />}>
        <BrandEditorPage />
      </BrowserOnly>
    </main>
  );
}
