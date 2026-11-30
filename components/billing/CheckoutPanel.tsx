"use client";

// Checkout SIMULASI (S10). Tidak ada payment gateway, tidak ada input kartu/rekening, tidak ada uang yang bergerak.
// "Bayar (simulasi)" hanya mengubah plan/credits di store lokal. Roadmap: QRIS via Midtrans/Xendit (Bagian 5.3).
import { CircleCheck, FlaskConical, Loader2, QrCode } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatRupiah, PLANS, TOPUP } from "@/lib/credits";
import { useRupaStore, type Plan } from "@/lib/store";

export type CheckoutItem = { kind: "plan"; plan: Exclude<Plan, "gratis"> } | { kind: "topup"; packs: number };

const METHODS = [
  { id: "qris", label: "QRIS", hint: "Scan dari e-wallet atau m-banking" },
  { id: "va", label: "Virtual account bank", hint: "Transfer lewat ATM / aplikasi bank" },
  { id: "ewallet", label: "E-wallet", hint: "GoPay, OVO, DANA, ShopeePay" },
] as const;

export function checkoutSummary(item: CheckoutItem) {
  if (item.kind === "topup") {
    return {
      title: `Top-up ${item.packs * TOPUP.credits} kredit`,
      note: `${item.packs} × ${TOPUP.credits} kredit AI. Kredit top-up tidak kedaluwarsa.`,
      total: item.packs * TOPUP.price,
      credits: item.packs * TOPUP.credits,
    };
  }
  const p = PLANS[item.plan];
  const per = p.period === "bulan" ? " / bulan" : " (sekali bayar)";
  return {
    title: `Paket ${p.name}`,
    note: p.period === "bulan" ? `Menambah ${p.monthlyCredits} kredit AI per bulan. Demo ini tidak menagih ulang.` : "Membuka semua ekspor tanpa watermark ringkasan. Kredit AI tetap 10 per bulan.",
    total: p.price,
    credits: p.period === "bulan" ? p.monthlyCredits : 0,
    per,
  };
}

export function CheckoutPanel({ item, onDone, onCancel, onPaid }: { item: CheckoutItem; onDone: () => void; onCancel: () => void; onPaid?: () => void }) {
  const purchasePlan = useRupaStore((s) => s.purchasePlan);
  const topUp = useRupaStore((s) => s.topUp);
  const credits = useRupaStore((s) => s.credits);
  const [method, setMethod] = useState<(typeof METHODS)[number]["id"]>("qris");
  const [phase, setPhase] = useState<"form" | "processing" | "done" | "failed">("form");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const s = checkoutSummary(item);

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  function pay() {
    setPhase("processing");
    timer.current = setTimeout(() => {
      const ok = item.kind === "topup" ? (topUp(item.packs), true) : purchasePlan(item.plan);
      setPhase(ok ? "done" : "failed");
      if (ok) onPaid?.();
    }, 1100);
  }

  if (phase === "done") {
    return (
      <div className="flex flex-col items-center gap-3 py-2 text-center" data-testid="checkout-done">
        <CircleCheck className="size-12 text-emerald-600" aria-hidden />
        <h3 className="text-lg font-bold">Pembayaran simulasi berhasil</h3>
        <p className="text-sm text-muted-foreground">
          {item.kind === "topup" ? `+${s.credits} kredit ditambahkan.` : `Paket ${PLANS[item.plan].name} aktif.`} Saldo kredit sekarang <strong data-testid="checkout-balance">{credits}</strong>.
        </p>
        <p className="text-xs text-muted-foreground">Mode Demo: tidak ada uang yang dipindahkan.</p>
        <button type="button" onClick={onDone} className="inline-flex h-12 items-center justify-center rounded-xl bg-foreground px-6 text-base font-medium text-background hover:bg-foreground/85" data-testid="checkout-continue">
          Lanjut
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="inline-flex items-center gap-2 self-start rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900" data-testid="demo-label">
        <FlaskConical className="size-4" aria-hidden /> Mode Demo
      </p>
      <p className="text-sm text-muted-foreground">Ini hanya simulasi untuk melihat alurnya. Tidak ada pembayaran sungguhan dan kamu tidak perlu mengisi data kartu atau rekening.</p>

      <div className="rounded-xl border bg-muted/40 p-4">
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-semibold">{s.title}</span>
          <span className="text-lg font-bold" data-testid="checkout-total">
            {formatRupiah(s.total)}
            {"per" in s && s.per ? <span className="text-sm font-normal text-muted-foreground">{s.per}</span> : null}
          </span>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{s.note}</p>
      </div>

      <fieldset className="flex flex-col gap-2" disabled={phase === "processing"}>
        <legend className="mb-1 text-sm font-medium">Cara bayar (contoh)</legend>
        {METHODS.map((m) => (
          <label key={m.id} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 ${method === m.id ? "border-foreground bg-muted" : "hover:bg-muted/50"}`}>
            <input type="radio" name="method" value={m.id} checked={method === m.id} onChange={() => setMethod(m.id)} className="size-4" />
            <span className="flex flex-col">
              <span className="text-sm font-medium">{m.label}</span>
              <span className="text-xs text-muted-foreground">{m.hint}</span>
            </span>
            {m.id === "qris" && <QrCode className="ml-auto size-5 text-muted-foreground" aria-hidden />}
          </label>
        ))}
      </fieldset>

      {phase === "failed" && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">Paket ini tidak bisa dibeli dari paketmu sekarang.</p>}

      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <button
          type="button"
          onClick={pay}
          disabled={phase === "processing"}
          className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-foreground px-5 text-base font-medium text-background hover:bg-foreground/85 disabled:opacity-60"
          data-testid="pay-simulated"
        >
          {phase === "processing" ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden /> Memproses…
            </>
          ) : (
            "Bayar (simulasi)"
          )}
        </button>
        <button type="button" onClick={onCancel} disabled={phase === "processing"} className="inline-flex h-12 items-center justify-center rounded-xl border px-5 text-base hover:bg-muted disabled:opacity-60">
          Batal
        </button>
      </div>
    </div>
  );
}
