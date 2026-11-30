// Banner wajib untuk setiap hasil AI yang BUKAN dari AI asli (source !== "live").
// Dipakai ulang di semua halaman yang menampilkan hasil AI (konsep, editor, studio, …).
import { Info } from "lucide-react";
import type { AiSource } from "@/lib/schemas";

const DETAIL: Record<Exclude<AiSource, "live">, string> = {
  mock: "Aplikasi sedang memakai data contoh (brand “Kopi Senja”), jadi isinya belum menyesuaikan jawabanmu.",
  fallback: "AI sedang sibuk atau gagal menjawab, jadi kami tampilkan data contoh (brand “Kopi Senja”) supaya kamu tetap bisa mencoba.",
};

export function SourceBanner({ source, className = "" }: { source: AiSource | null | undefined; className?: string }) {
  if (!source || source === "live") return null;
  return (
    <div
      role="status"
      className={`flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 ${className}`}
    >
      <Info className="mt-0.5 size-5 shrink-0 text-amber-600" aria-hidden />
      <p>
        <strong className="font-semibold">Mode contoh: hasil ini bukan dari AI untuk brand-mu.</strong>{" "}
        <span className="text-amber-900/90">{DETAIL[source]}</span>
      </p>
    </div>
  );
}
