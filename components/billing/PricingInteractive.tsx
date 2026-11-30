"use client";

// Bagian interaktif halaman /pricing (S10): kartu paket yang sadar paket aktif, kartu top-up, dan satu dialog checkout
// SIMULASI. Membaca store → dirender di browser (lewat BrowserOnly di halaman).
import { Check, Coins } from "lucide-react";
import { useState } from "react";
import { Modal } from "@/components/brand/Modal";
import { canPurchase, formatRupiah, PLAN_ORDER, PLANS, TOPUP } from "@/lib/credits";
import { useRupaStore, type Plan } from "@/lib/store";
import { CheckoutPanel, type CheckoutItem } from "./CheckoutPanel";

const FEATURES: Record<Plan, string[]> = {
  gratis: ["1 brand, 3 konsep", "Edit manual tanpa batas", "10 kredit AI / bulan", "Ringkasan PNG (ada watermark)"],
  brandkit_pro: ["Semua ekspor: PDF, Prompt Pack, JSON, CSS/Tailwind, Canva", "Ringkasan PNG tanpa watermark", "10 kredit AI / bulan (+ top-up)"],
  starter: ["Semua yang ada di Brand Kit Pro", "150 kredit AI / bulan", "Poster tanpa watermark"],
  pro: ["Semua yang ada di Starter", "500 kredit AI / bulan", "3 brand", "Kalender konten 30 hari (segera hadir)"],
};

export function PricingInteractive() {
  const plan = useRupaStore((s) => s.plan);
  const credits = useRupaStore((s) => s.credits);
  const resetDemoPlan = useRupaStore((s) => s.resetDemoPlan);
  const [item, setItem] = useState<CheckoutItem | null>(null);
  const close = () => setItem(null);

  return (
    <div className="flex flex-col gap-6">
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm" data-testid="pricing-status">
        <span>
          Paketmu: <strong data-testid="current-plan">{PLANS[plan].name}</strong>
        </span>
        <span className="inline-flex items-center gap-1">
          <Coins className="size-4 text-amber-600" aria-hidden /> Sisa kredit: <strong data-testid="pricing-credits">{credits}</strong>
        </span>
      </p>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {PLAN_ORDER.map((p) => {
          const info = PLANS[p];
          const active = p === plan;
          const buy = p !== "gratis" && canPurchase(plan, p);
          return (
            <article key={p} className={`flex flex-col gap-3 rounded-2xl border bg-card p-5 ${active ? "border-foreground ring-1 ring-foreground" : ""}`} data-testid={`plan-${p}`}>
              <header>
                <h3 className="text-lg font-bold">{info.name}</h3>
                <p className="text-sm text-muted-foreground">{info.tagline}</p>
              </header>
              <p className="text-3xl font-bold tracking-tight">
                {info.price === 0 ? "Rp0" : formatRupiah(info.price)}
                <span className="text-sm font-normal text-muted-foreground">{info.period === "bulan" ? " /bulan" : info.period === "sekali" ? " sekali bayar" : ""}</span>
              </p>
              <ul className="flex flex-1 flex-col gap-1.5 text-sm">
                {FEATURES[p].map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden /> {f}
                  </li>
                ))}
              </ul>
              {buy ? (
                <button
                  type="button"
                  onClick={() => setItem({ kind: "plan", plan: p as Exclude<Plan, "gratis"> })}
                  className="inline-flex h-12 items-center justify-center rounded-xl bg-foreground px-4 text-base font-medium text-background hover:bg-foreground/85"
                  data-testid={`buy-${p}`}
                >
                  {info.period === "bulan" ? "Pilih paket (demo)" : "Beli (demo)"}
                </button>
              ) : (
                <span className="inline-flex h-12 items-center justify-center rounded-xl border bg-muted/50 px-4 text-sm font-medium text-muted-foreground" data-testid={`state-${p}`}>
                  {active ? "Paket aktif" : p === "gratis" ? "Selalu tersedia" : "Sudah termasuk di paketmu"}
                </span>
              )}
            </article>
          );
        })}
      </div>

      <section className="flex flex-col gap-3 rounded-2xl border bg-amber-50 p-5 sm:flex-row sm:items-center sm:justify-between" aria-label="Top-up kredit">
        <div>
          <h3 className="text-lg font-bold">Top-up kredit</h3>
          <p className="text-sm text-amber-950/80">
            {formatRupiah(TOPUP.price)} untuk {TOPUP.credits} kredit AI. Cocok kalau usahamu ramai musiman. Kredit top-up tidak kedaluwarsa.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setItem({ kind: "topup", packs: 1 })}
          className="inline-flex h-12 shrink-0 items-center justify-center rounded-xl bg-foreground px-5 text-base font-medium text-background hover:bg-foreground/85"
          data-testid="buy-topup"
        >
          Top-up (demo)
        </button>
      </section>

      <button type="button" onClick={resetDemoPlan} className="self-start text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground" data-testid="reset-demo">
        Kembalikan ke paket Gratis (ulang demo)
      </button>

      <Modal open={item !== null} onClose={close} title="Checkout">
        {item && <CheckoutPanel item={item} onDone={close} onCancel={close} />}
      </Modal>
    </div>
  );
}
