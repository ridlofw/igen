// Navbar global (S10): logo, tautan Harga, saldo kredit, dan dialog top-up. Disembunyikan saat dicetak.
import Link from "next/link";
import { BrowserOnly } from "@/components/BrowserOnly";
import { CreditBadge } from "@/components/billing/CreditBadge";
import { TopUpDialog } from "@/components/billing/TopUpDialog";

export function SiteNav() {
  return (
    <nav aria-label="Navigasi utama" className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur print:hidden">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-3 px-4">
        <div className="flex items-center gap-1 sm:gap-3">
          <Link href="/" className="inline-flex min-h-11 items-center pr-2 font-bold tracking-[0.2em]">
            RUPA
          </Link>
          <Link href="/pricing" className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
            Harga
          </Link>
        </div>
        <BrowserOnly fallback={<span className="h-10 w-24" aria-hidden />}>
          <CreditBadge />
          <TopUpDialog />
        </BrowserOnly>
      </div>
    </nav>
  );
}
