"use client";

// Tampilan bila brand tidak ada di browser ini. Menawarkan buat baru ATAU impor berkas .json (gratis).
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { ImportBrandButton } from "./ImportBrandButton";

export function NoBrand() {
  return (
    <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Brand tidak ditemukan</h1>
      <p className="text-muted-foreground">Data brand disimpan di browser ini. Mungkin dibuat di perangkat atau browser lain.</p>
      <Link href="/wizard" className={buttonVariants({ size: "lg", className: "h-12 px-5 text-base" })}>
        Buat Brand Kit baru
      </Link>
      <div className="flex flex-col items-center gap-1">
        <span className="text-sm text-muted-foreground">Punya berkas cadangan dari RUPA?</span>
        <ImportBrandButton />
      </div>
    </div>
  );
}
