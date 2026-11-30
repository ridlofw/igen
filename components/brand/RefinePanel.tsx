"use client";

// "✨ Perbaiki dengan AI · 1 kredit" untuk SATU bagian Brand Kit.
// - live/mock → field bagian itu langsung diganti (lib/refine.ts applyRefine) lalu kredit −1. Ada tombol "Urungkan".
// - fallback (AI gagal) → TIDAK diterapkan & kredit TIDAK dipotong; contoh ditawarkan sebagai pratinjau (gratis).
// Panggilan AI hanya dari klik.
import { Loader2, Sparkles, Undo2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SourceBanner } from "@/components/brand/SourceBanner";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/wizard/controls";
import { fetchRefine, FriendlyError } from "@/lib/brand-client";
import { applyRefine, REFINE_SECTIONS, restoreSection, snapshotSection } from "@/lib/refine";
import type { AiSource, RefineTarget } from "@/lib/schemas";
import { ensureCredits } from "@/lib/credits-gate";
import { useRupaStore } from "@/lib/store";

type Done = { summary: string; source: AiSource; before: Record<string, unknown> };
type Proposal = { summary: string; values: Record<string, unknown> };

function previewText(v: unknown): string {
  if (Array.isArray(v)) return v.map((x) => (typeof x === "object" && x ? (x as { name?: string }).name ?? "…" : String(x))).join(" · ");
  return String(v);
}

export function RefinePanel({ brandId, target }: { brandId: string; target: RefineTarget }) {
  const section = REFINE_SECTIONS[target];
  const credits = useRupaStore((s) => s.credits);
  const [open, setOpen] = useState(false);
  const [instruction, setInstruction] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const apply = (values: Record<string, unknown>) => {
    const { brands, updateBrand } = useRupaStore.getState();
    const cur = brands[brandId];
    if (!cur) throw new FriendlyError("Brand tidak ditemukan.");
    const before = snapshotSection(cur.kit, target);
    const kit = applyRefine(cur.kit, target, values); // throw jika tidak valid
    updateBrand(brandId, { kit });
    return before;
  };

  async function submit() {
    if (loading) return;
    const text = instruction.trim();
    if (!text) return setError("Tulis dulu mau diperbaiki seperti apa.");
    const state = useRupaStore.getState();
    const brand = state.brands[brandId];
    if (!brand) return;
    if (!ensureCredits(1)) return;
    setError(null);
    setDone(null);
    setProposal(null);
    setLoading(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const res = await fetchRefine({ brandKit: brand.kit, answers: brand.answers, target, instruction: text }, ctrl.signal);
      if (res.source === "fallback") {
        setProposal({ summary: res.data.summary, values: res.data.values });
        return;
      }
      if (!useRupaStore.getState().spendCredits(1)) return setError("Kreditmu habis.");
      let before: Record<string, unknown>;
      try {
        before = apply(res.data.values);
      } catch {
        useRupaStore.setState((s) => ({ credits: s.credits + 1 })); // hasil tidak terpakai → kredit kembali
        throw new FriendlyError("Hasil AI tidak bisa dipakai. Coba lagi.");
      }
      setDone({ summary: res.data.summary, source: res.source, before });
      setInstruction("");
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setError(e instanceof FriendlyError ? e.message : "Maaf, ada gangguan. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  const undo = () => {
    if (!done) return;
    const { brands, updateBrand } = useRupaStore.getState();
    const cur = brands[brandId];
    if (cur) updateBrand(brandId, { kit: restoreSection(cur.kit, target, done.before) });
    setDone(null);
  };

  if (!open) {
    return (
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-xl bg-violet-50 px-3 text-sm font-semibold text-violet-900 ring-1 ring-violet-200 hover:bg-violet-100"
          data-refine={target}
        >
          <Sparkles className="size-4" aria-hidden /> Perbaiki dengan AI · 1 kredit
        </button>
        {done && <DoneNote done={done} onUndo={undo} onClose={() => setDone(null)} />}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-violet-50/70 p-3 ring-1 ring-violet-200 sm:p-4" data-refine-panel={target}>
      <div className="flex items-start justify-between gap-2">
        <label htmlFor={`refine-${target}`} className="text-sm font-semibold text-violet-950">
          ✨ Mau “{section.label}” diperbaiki seperti apa?
        </label>
        <button
          type="button"
          onClick={() => {
            abortRef.current?.abort();
            setOpen(false);
            setError(null);
            setProposal(null);
          }}
          aria-label="Tutup"
          className="-m-1 flex size-9 items-center justify-center rounded-lg text-violet-900 hover:bg-violet-100"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {section.suggestions.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setInstruction(s)}
            className="min-h-9 rounded-full border border-violet-200 bg-white px-3 text-xs font-medium text-violet-900 hover:bg-violet-100"
          >
            {s}
          </button>
        ))}
      </div>
      <textarea
        id={`refine-${target}`}
        value={instruction}
        maxLength={500}
        rows={2}
        placeholder="Contoh: lebih lucu dan cocok untuk anak kos"
        onChange={(e) => setInstruction(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            void submit();
          }
        }}
        className={`${inputClass} min-h-16 resize-y bg-white py-2.5`}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => void submit()} disabled={loading} className="h-11 gap-2 px-4 text-sm" data-testid="refine-submit">
          {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
          {loading ? "Sedang memperbaiki…" : "Perbaiki (1 kredit)"}
        </Button>
        <span className="text-xs text-violet-900/80">
          {credits < 1 ? "Kredit habis, klik tombol untuk isi ulang." : `Sisa kredit: ${credits}`} · Hanya bagian ini yang diganti.
        </span>
      </div>
      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-900">
          {error}
        </p>
      )}
      {proposal && (
        <div className="flex flex-col gap-2 rounded-xl bg-white p-3 ring-1 ring-amber-200">
          <SourceBanner source="fallback" />
          <p className="text-sm">AI belum berhasil memperbaiki bagian ini, jadi <strong>kredit tidak dipotong</strong>. Ini contoh hasilnya:</p>
          <ul className="list-disc pl-5 text-sm text-muted-foreground">
            {section.fields.map((f) => (
              <li key={f}>{previewText(proposal.values[f])}</li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="h-10 px-3"
              onClick={() => {
                try {
                  const before = apply(proposal.values);
                  setDone({ summary: proposal.summary, source: "fallback", before });
                  setProposal(null);
                  setOpen(false);
                } catch {
                  setError("Contoh tidak bisa dipakai.");
                }
              }}
            >
              Pakai contoh ini (gratis)
            </Button>
            <Button className="h-10 px-3" onClick={() => void submit()} disabled={loading}>
              Coba lagi
            </Button>
          </div>
        </div>
      )}
      {done && <DoneNote done={done} onUndo={undo} onClose={() => setDone(null)} />}
    </div>
  );
}

function DoneNote({ done, onUndo, onClose }: { done: Done; onUndo: () => void; onClose: () => void }) {
  return (
    <div role="status" className="flex flex-col gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-950 ring-1 ring-emerald-200">
      <div className="flex items-start gap-2">
        <Sparkles className="mt-0.5 size-4 shrink-0 text-emerald-700" aria-hidden />
        <p className="flex-1">
          <strong className="font-semibold">Sudah diperbaiki.</strong> {done.summary}
        </p>
        <button type="button" onClick={onClose} aria-label="Tutup catatan" className="-m-1 flex size-8 items-center justify-center rounded-lg hover:bg-emerald-100">
          <X className="size-4" aria-hidden />
        </button>
      </div>
      {done.source !== "live" && <SourceBanner source={done.source} />}
      <button
        type="button"
        onClick={onUndo}
        className="inline-flex min-h-9 items-center gap-1.5 self-start rounded-lg px-2 text-xs font-medium hover:bg-emerald-100"
      >
        <Undo2 className="size-3.5" aria-hidden /> Urungkan perubahan ini
      </button>
    </div>
  );
}
