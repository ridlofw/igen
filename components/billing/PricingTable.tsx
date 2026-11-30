// Tabel perbandingan paket (Bagian 5.2) + daftar biaya kredit. Server component statis; angka diambil dari lib/credits.ts.
import { Check, Minus } from "lucide-react";
import { CREDIT_COST, formatRupiah, PLAN_ORDER, PLANS } from "@/lib/credits";
import type { Plan } from "@/lib/store";

type Cell = boolean | string;
const ROWS: { label: string; values: Record<Plan, Cell> }[] = [
  { label: "Buat Brand Kit (3 konsep)", values: { gratis: "1 brand", brandkit_pro: "1 brand", starter: "1 brand", pro: "3 brand" } },
  { label: "Edit manual", values: { gratis: "Tanpa batas", brandkit_pro: "Tanpa batas", starter: "Tanpa batas", pro: "Tanpa batas" } },
  { label: "Ringkasan PNG", values: { gratis: "Ada watermark", brandkit_pro: "Tanpa watermark", starter: "Tanpa watermark", pro: "Tanpa watermark" } },
  { label: "Ekspor PDF, Prompt Pack, JSON, CSS/Tailwind, Canva", values: { gratis: false, brandkit_pro: true, starter: true, pro: true } },
  { label: "Kredit AI per bulan", values: { gratis: "10", brandkit_pro: "10 (+ top-up)", starter: "150", pro: "500" } },
  { label: "Poster tanpa watermark", values: { gratis: false, brandkit_pro: false, starter: true, pro: true } },
  { label: "Kalender konten 30 hari", values: { gratis: false, brandkit_pro: false, starter: false, pro: "Segera hadir" } },
];

function price(plan: Plan) {
  const p = PLANS[plan];
  if (p.price === 0) return "Rp0";
  return `${formatRupiah(p.price)}${p.period === "bulan" ? "/bln" : " sekali"}`;
}

function Value({ v }: { v: Cell }) {
  if (v === true) return <Check className="mx-auto size-5 text-emerald-600" aria-label="Termasuk" />;
  if (v === false) return <Minus className="mx-auto size-5 text-muted-foreground/60" aria-label="Tidak termasuk" />;
  return <span>{v}</span>;
}

export function PricingTable() {
  return (
    <div className="overflow-x-auto rounded-2xl border" data-testid="pricing-table">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <caption className="sr-only">Perbandingan paket RUPA</caption>
        <thead>
          <tr className="border-b bg-muted/50">
            <th scope="col" className="px-4 py-3 font-semibold">Fitur</th>
            {PLAN_ORDER.map((p) => (
              <th key={p} scope="col" className="px-3 py-3 text-center">
                <span className="block font-semibold">{PLANS[p].name}</span>
                <span className="block text-xs font-normal text-muted-foreground">{price(p)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.label} className="border-b last:border-0">
              <th scope="row" className="px-4 py-3 font-medium">{r.label}</th>
              {PLAN_ORDER.map((p) => (
                <td key={p} className="px-3 py-3 text-center">
                  <Value v={r.values[p]} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const COST_ROWS: [string, number][] = [
  ["Perbaiki satu bagian dengan AI", CREDIT_COST.refine],
  ["Set ide konten", CREDIT_COST.ideas],
  ["Caption + skor konsistensi", CREDIT_COST.caption],
  ["3 variasi teks poster (render poster gratis)", CREDIT_COST.headlines],
  ["Naskah video", CREDIT_COST.script],
];

export function CreditCostList() {
  return (
    <ul className="grid gap-x-8 gap-y-1 text-sm sm:grid-cols-2" data-testid="credit-costs">
      {COST_ROWS.map(([label, cost]) => (
        <li key={label} className="flex items-baseline justify-between gap-3 border-b border-dashed py-1.5">
          <span>{label}</span>
          <strong className="whitespace-nowrap">{cost} kredit</strong>
        </li>
      ))}
    </ul>
  );
}
