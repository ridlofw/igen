// Navbar global: logo IGEN, tautan info & workspace (saat masuk Mode Demo), saldo kredit, dan modal login/top-up. Disembunyikan saat dicetak.
import Link from "next/link";
import { Suspense } from "react";
import { NavExtras } from "@/components/NavExtras";

export function SiteNav() {
  return (
    <nav aria-label="Navigasi utama" className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur print:hidden">
      <div className="relative mx-auto flex h-14 w-full max-w-7xl items-center gap-2 px-4 sm:gap-3">
        <Link href="/" className="inline-flex min-h-11 shrink-0 items-center pr-2 font-bold tracking-[0.2em] transition-opacity duration-200 hover:opacity-75">
          IGEN
        </Link>
        <Suspense fallback={<span className="ml-auto h-10 w-24" aria-hidden />}>
          <NavExtras />
        </Suspense>
      </div>
    </nav>
  );
}
