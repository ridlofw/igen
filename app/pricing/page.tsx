// Harga & paket (S10). Konten statis di server; kartu paket/top-up/checkout simulasi membaca store → hanya di browser.
import { Building2, FlaskConical } from "lucide-react";
import type { Metadata } from "next";
import { BrowserOnly } from "@/components/BrowserOnly";
import { PricingInteractive } from "@/components/billing/PricingInteractive";
import { CreditCostList, PricingTable } from "@/components/billing/PricingTable";

export const metadata: Metadata = {
  title: "Harga — RUPA",
  description: "Paket RUPA: Gratis, Brand Kit Pro sekali bayar, Starter, dan Pro. Edit manual selalu gratis.",
};

export default function PricingPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:py-12">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Bayar sesuai kebutuhan usahamu</h1>
        <p className="max-w-2xl text-muted-foreground">
          Edit manual selalu gratis. Kredit hanya dipakai saat kamu meminta bantuan AI. Brand Kit cukup dibayar sekali; Content Studio memakai kredit yang bisa kamu isi ulang kapan saja.
        </p>
        <p className="inline-flex items-start gap-2 self-start rounded-xl bg-amber-100 px-3 py-2 text-sm text-amber-950" data-testid="demo-banner">
          <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            <strong>Mode Demo.</strong> Pembayaran di halaman ini hanya simulasi: tidak ada uang yang dipindahkan. Harga adalah hipotesis yang sedang diuji.
          </span>
        </p>
      </header>

      <BrowserOnly fallback={<div className="h-72 animate-pulse rounded-2xl bg-muted" aria-busy="true" />}>
        <PricingInteractive />
      </BrowserOnly>

      <section className="flex flex-col gap-3" aria-labelledby="bandingkan">
        <h2 id="bandingkan" className="text-xl font-bold">Bandingkan paket</h2>
        <PricingTable />
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="biaya-kredit">
        <h2 id="biaya-kredit" className="text-xl font-bold">Berapa kredit tiap aksi?</h2>
        <CreditCostList />
        <p className="text-sm text-muted-foreground">Kalau AI sedang gagal dan yang tampil hanya contoh, kreditmu tidak dipotong.</p>
      </section>

      <section className="flex flex-col gap-2 rounded-2xl border bg-card p-5" aria-labelledby="mitra" data-testid="b2b2c">
        <h2 id="mitra" className="flex items-center gap-2 text-xl font-bold">
          <Building2 className="size-5" aria-hidden /> Untuk mitra pembina UMKM
        </h2>
        <p className="text-sm">
          Dinas Koperasi &amp; UMKM, bank penyalur KUR, inkubator, marketplace, dan komunitas bisa membeli lisensi massal untuk UMKM binaan, misalnya sekitar <strong>Rp15.000 per UMKM per bulan</strong>.
        </p>
        <p className="text-sm text-muted-foreground">Skema ini masih tahap rencana (hipotesis) dan belum dijual di demo ini.</p>
      </section>
    </main>
  );
}
