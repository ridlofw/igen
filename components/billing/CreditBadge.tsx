"use client";

// Saldo kredit + nama paket di navbar (S10). Satu-satunya elemen dengan data-testid="credits".
// Klik → dialog top-up. Membaca store → hanya dirender di browser (lewat SiteNav + BrowserOnly).
import { Coins } from "lucide-react";
import { PLANS } from "@/lib/credits";
import { useRupaStore } from "@/lib/store";
import { useUiStore } from "@/lib/ui-store";

export function CreditBadge() {
  const credits = useRupaStore((s) => s.credits);
  const plan = useRupaStore((s) => s.plan);
  const openTopUp = useUiStore((s) => s.openTopUp);
  return (
    <div className="flex items-center gap-2">
      <span className="hidden rounded-full bg-muted px-2.5 py-1 text-xs font-medium sm:inline" data-testid="plan-badge">
        {PLANS[plan].name}
      </span>
      <button
        type="button"
        onClick={() => openTopUp()}
        title="Isi ulang kredit"
        className="inline-flex h-10 items-center gap-1.5 rounded-full border bg-card px-3 text-sm font-medium hover:bg-muted"
        data-testid="credits"
      >
        <Coins className="size-4 text-amber-600" aria-hidden /> {credits} kredit
      </button>
    </div>
  );
}
