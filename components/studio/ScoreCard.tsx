// Kartu Brand Consistency Score: angka besar + progress bar + rincian per rubrik + confidence.
// Rincian dibagi dua: penilaian AI (Decisions API, 70%) dan aturan kode (30%) — supaya jelas dari mana angkanya.
import { Bot, ListChecks, TriangleAlert } from "lucide-react";
import { LOW_CONFIDENCE, scoreLabel, SCORE_WEIGHTS } from "@/lib/score";
import type { ScoreResult } from "@/lib/schemas";

const TONE = {
  good: { text: "text-emerald-700", bar: "bg-emerald-500", chip: "bg-emerald-50 text-emerald-900 ring-emerald-200" },
  ok: { text: "text-sky-700", bar: "bg-sky-500", chip: "bg-sky-50 text-sky-900 ring-sky-200" },
  warn: { text: "text-amber-700", bar: "bg-amber-500", chip: "bg-amber-50 text-amber-900 ring-amber-200" },
  bad: { text: "text-rose-700", bar: "bg-rose-500", chip: "bg-rose-50 text-rose-900 ring-rose-200" },
} as const;

const toneOf = (n: number) => scoreLabel(n).tone;

function Bar({ value, label }: { value: number; label: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className="h-2 w-full overflow-hidden rounded-full bg-muted"
    >
      <div className={`h-full rounded-full ${TONE[toneOf(value)].bar}`} style={{ width: `${value}%` }} />
    </div>
  );
}

export function ScoreCard({ score, stale }: { score: ScoreResult; stale?: boolean }) {
  const label = scoreLabel(score.total);
  const t = TONE[label.tone];
  const decision = score.items.filter((i) => i.kind === "decision");
  const rules = score.items.filter((i) => i.kind === "rule");

  return (
    <section aria-label="Brand Consistency Score" className="flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:p-5" data-testid="score-card">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground">Brand Consistency Score</h3>
          <p className="flex items-baseline gap-1">
            <span className={`text-5xl font-bold tabular-nums ${t.text}`} data-testid="score-total">
              {score.total}
            </span>
            <span className="text-lg text-muted-foreground">/100</span>
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5 text-right">
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ring-1 ${t.chip}`}>{label.label}</span>
          <span className="text-xs text-muted-foreground" data-testid="score-confidence">
            Keyakinan penilaian AI: {Math.round(score.confidence * 100)}%
          </span>
        </div>
      </div>
      <Bar value={score.total} label="Skor total" />
      {stale && (
        <p role="status" className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-950 ring-1 ring-amber-200">
          <TriangleAlert className="size-4 shrink-0" aria-hidden /> Caption sudah kamu ubah. Skor ini untuk versi sebelumnya; tekan “Hitung ulang skor”.
        </p>
      )}

      <Group
        icon={<Bot className="size-4" aria-hidden />}
        title="Penilaian AI"
        weight={SCORE_WEIGHTS.decision}
        value={score.decisionScore}
        items={decision}
      />
      <Group
        icon={<ListChecks className="size-4" aria-hidden />}
        title="Aturan brand (dicek kode)"
        weight={SCORE_WEIGHTS.rule}
        value={score.ruleScore}
        items={rules}
      />
      <p className="text-xs text-muted-foreground">
        Rumus: {Math.round(SCORE_WEIGHTS.decision * 100)}% penilaian AI + {Math.round(SCORE_WEIGHTS.rule * 100)}% aturan kode ={" "}
        {score.decisionScore} × 0,7 + {score.ruleScore} × 0,3 ≈ {score.total}. Skor ini alat bantu, bukan jaminan hasil penjualan.
      </p>
    </section>
  );
}

function Group({
  icon,
  title,
  weight,
  value,
  items,
}: {
  icon: React.ReactNode;
  title: string;
  weight: number;
  value: number;
  items: ScoreResult["items"];
}) {
  return (
    <div className="flex flex-col gap-3">
      <h4 className="flex items-center gap-2 text-sm font-semibold">
        {icon} {title}
        <span className="ml-auto text-xs font-normal text-muted-foreground">
          {value}/100 · bobot {Math.round(weight * 100)}%
        </span>
      </h4>
      <ul className="flex flex-col gap-3">
        {items.map((i) => {
          const low = i.kind === "decision" && i.confidence !== null && i.confidence < LOW_CONFIDENCE;
          return (
            <li key={i.key} className="flex flex-col gap-1.5" data-score-item={i.key}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-medium">{i.label}</span>
                <span className={`text-sm font-semibold tabular-nums ${TONE[toneOf(i.score)].text}`}>{i.score}</span>
              </div>
              <Bar value={i.score} label={i.label} />
              <p className="text-xs text-muted-foreground">
                {i.note}
                {i.confidence !== null && <> · yakin {Math.round(i.confidence * 100)}%</>}
                {low && <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-900">kurang yakin, cek manual</span>}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
