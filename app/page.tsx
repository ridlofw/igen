// Landing page IGEN. Server component statis; hanya tombol "Coba contoh" yang client.
import { Check, ClipboardList, Palette, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { TryExampleButton } from "@/components/billing/TryExampleButton";
import { buttonVariants } from "@/components/ui/button";
import { formatRupiah, PLAN_ORDER, PLANS, TOPUP } from "@/lib/credits";

const STEPS = [
  { icon: ClipboardList, title: "Jawab pertanyaan singkat", text: "Tentang usaha, pelanggan, dan gaya yang kamu suka. Pakai bahasa sehari-hari, tanpa istilah desain." },
  { icon: Palette, title: "Pilih 1 dari 3 konsep brand", text: "Bandingkan warna, huruf, dan gaya bicara. Semuanya bisa kamu ubah sendiri di editor, gratis." },
  { icon: Sparkles, title: "Buat konten yang selalu senada", text: "Ide, caption, poster, dan naskah video mengikuti Brand Kit-mu, lengkap dengan skor konsistensi." },
];

const COMPARE: [string, string, string][] = [
  ["Cara pakai", "Kotak kosong, harus pintar menulis prompt", "Pertanyaan bahasa awam + 3 konsep untuk dipilih"],
  ["Ingatan tentang brand", "Hilang setiap chat baru", "Brand Kit tersimpan dan otomatis dipakai di setiap hasil"],
  ["Konsistensi visual", "Warna dan huruf berubah-ubah, teks bisa typo", "Poster dirender kode: warna, huruf, dan logo selalu sama"],
  ["Kualitas warna", "AI mengira-ngira", "Palet dihitung algoritma + cek keterbacaan (WCAG)"],
  ["Hasil akhir", "Teks saran", "Aset siap pakai: PNG feed/story, PDF guideline, caption, naskah video"],
  ["Kontrol", "Tulis ulang prompt", "Editor visual + “Perbaiki dengan AI” per bagian"],
  ["Konteks lokal", "Umum", "Kalender momen Indonesia + tren terkurasi"],
  ["Cek kualitas", "Tidak ada", "Brand Consistency Score untuk setiap caption"],
];

const ctaPrimary = buttonVariants({ size: "lg", className: "h-12 px-6 text-base" });
const ctaSecondary = "inline-flex h-12 items-center justify-center gap-2 rounded-lg border bg-background px-6 text-base font-medium hover:bg-muted disabled:opacity-60";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      {/* Hero */}
      <section className="mx-auto flex w-full max-w-4xl flex-col items-center gap-6 px-4 py-14 text-center sm:py-24">
        <p className="rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-900">Untuk UMKM Indonesia</p>
        <h1 className="text-4xl leading-tight font-bold tracking-tight text-balance sm:text-6xl">Brand dan konten usahamu, tampil kompak dan profesional</h1>
        <p className="max-w-2xl text-lg text-muted-foreground text-pretty">
          IGEN membuatkan Brand Kit lengkap lewat beberapa pertanyaan mudah, lalu menjaga semua poster, caption, dan naskah video tetap senada. Tanpa skill desain, tanpa pusing menulis prompt.
        </p>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link href="/wizard" className={ctaPrimary} data-testid="cta-start">
            Buat Brand Kit Gratis
          </Link>
          <TryExampleButton className={ctaSecondary} />
        </div>
        <p className="text-sm text-muted-foreground">Gratis 10 kredit AI. Edit manual tanpa batas. Tidak perlu kartu.</p>
      </section>

      {/* 3 langkah */}
      <section id="langkah" className="scroll-mt-16 border-y bg-muted/40" aria-labelledby="heading-langkah">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-14">
          <h2 id="heading-langkah" className="text-center text-2xl font-bold sm:text-3xl">Tiga langkah saja</h2>
          <ol className="grid gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex flex-col gap-3 rounded-2xl border bg-card p-5">
                <span className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-full bg-foreground text-sm font-bold text-background">{i + 1}</span>
                  <s.icon className="size-6 text-muted-foreground" aria-hidden />
                </span>
                <h3 className="text-lg font-bold">{s.title}</h3>
                <p className="text-sm text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* IGEN vs AI biasa */}
      <section id="beda" className="mx-auto flex w-full max-w-6xl scroll-mt-16 flex-col gap-6 px-4 py-14" aria-labelledby="heading-beda">
        <div className="flex flex-col gap-2 text-center">
          <h2 id="heading-beda" className="text-2xl font-bold sm:text-3xl">Apa bedanya dengan AI biasa?</h2>
          <p className="text-muted-foreground">Gemini adalah mesinnya, IGEN adalah mobilnya: struktur, ingatan brand, dan hasil yang konsisten.</p>
        </div>
        <div className="overflow-x-auto rounded-2xl border" data-testid="compare-table">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <caption className="sr-only">Perbandingan IGEN dengan AI chat biasa</caption>
            <thead>
              <tr className="border-b bg-muted/50">
                <th scope="col" className="px-4 py-3 font-semibold">Aspek</th>
                <th scope="col" className="px-4 py-3 font-semibold">ChatGPT / Gemini biasa</th>
                <th scope="col" className="px-4 py-3 font-semibold">IGEN</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE.map(([a, b, c]) => (
                <tr key={a} className="border-b last:border-0">
                  <th scope="row" className="px-4 py-3 font-medium">{a}</th>
                  <td className="px-4 py-3 text-muted-foreground">
                    <span className="flex gap-2"><X className="mt-0.5 size-4 shrink-0 text-rose-500" aria-hidden />{b}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />{c}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Harga */}
      <section id="harga" className="scroll-mt-16 border-y bg-muted/40" aria-labelledby="heading-harga">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-14">
          <div className="flex flex-col gap-2 text-center">
            <h2 id="heading-harga" className="text-2xl font-bold sm:text-3xl">Harga yang ramah kantong UMKM</h2>
            <p className="text-muted-foreground">Mulai gratis. Brand Kit cukup dibayar sekali. Kredit AI bisa diisi ulang {formatRupiah(TOPUP.price)} per {TOPUP.credits} kredit.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PLAN_ORDER.map((p) => {
              const info = PLANS[p];
              return (
                <div key={p} className="flex flex-col gap-1 rounded-2xl border bg-card p-5" data-testid={`landing-plan-${p}`}>
                  <h3 className="font-bold">{info.name}</h3>
                  <p className="text-2xl font-bold">
                    {info.price === 0 ? "Rp0" : formatRupiah(info.price)}
                    <span className="text-sm font-normal text-muted-foreground">{info.period === "bulan" ? " /bulan" : info.period === "sekali" ? " sekali" : ""}</span>
                  </p>
                  <p className="text-sm text-muted-foreground">{info.monthlyCredits} kredit AI / bulan</p>
                  <p className="text-sm text-muted-foreground">{info.tagline}</p>
                </div>
              );
            })}
          </div>
          <div className="text-center">
            <Link href="/pricing" className="inline-flex min-h-11 items-center font-medium underline underline-offset-4">
              Lihat perbandingan lengkap
            </Link>
          </div>
        </div>
      </section>

      {/* CTA akhir */}
      <section className="mx-auto flex w-full max-w-3xl flex-col items-center gap-5 px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-balance sm:text-3xl">Siap membuat brand yang dikenali pelangganmu?</h2>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link href="/wizard" className={ctaPrimary}>
            Buat Brand Kit Gratis
          </Link>
          <TryExampleButton className={ctaSecondary} />
        </div>
      </section>

      <footer className="border-t px-4 py-6 text-center text-sm text-muted-foreground">
        IGEN · Brand Kit &amp; Content Studio untuk UMKM · Proyek kuliah, pembayaran hanya simulasi (Mode Demo)
      </footer>
    </main>
  );
}
