// Badge kontras WCAG 2.1 live (Bagian 6.7): "✅ Lolos AA" / "⚠️ Sulit dibaca". Dihitung kode dari warna MENTAH.
import { contrastRatio, wcagLevel } from "@/lib/color";

const fmt = (r: number) => r.toLocaleString("id-ID", { maximumFractionDigits: 1, minimumFractionDigits: 1 });

export function ContrastBadge({ fg, bg }: { fg: string; bg: string }) {
  const ratio = contrastRatio(fg, bg);
  const level = wcagLevel(ratio);
  const pass = level === "AA" || level === "AAA";
  return (
    <span
      data-level={level}
      data-ratio={ratio.toFixed(2)}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
        pass ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200" : "bg-amber-50 text-amber-900 ring-1 ring-amber-300"
      }`}
      title={`Rasio kontras ${fmt(ratio)} : 1 (minimal 4,5 : 1 untuk teks biasa)`}
    >
      {pass ? `✅ Lolos ${level}` : "⚠️ Sulit dibaca"}
      <span className="font-normal opacity-75">{fmt(ratio)}:1</span>
    </span>
  );
}
