"use client";

// Wizard 10 langkah (Bagian 4.1): satu pertanyaan per layar, progress bar, tombol kembali.
// Draf jawaban disimpan di store (localStorage) supaya tidak hilang saat reload.
import { ArrowLeft, ArrowRight, RefreshCw, Sparkles, TriangleExclamationPoint, Wand } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ImportBrandButton } from "@/components/brand/ImportBrandButton";
import { Button } from "@/components/ui/button";
import { exampleConcepts, fetchConcepts, FriendlyError } from "@/lib/brand-client";
import { buildPalette } from "@/lib/color";
import { fontVar } from "@/lib/fonts";
import {
  AUDIENCE_AGES,
  AUDIENCE_AREA,
  AUDIENCE_GENDER,
  AUDIENCE_SEGMENTS,
  LANGUAGE_STYLE,
  MOOD,
  MOOD_FONT_PAIRS,
  PERSONALITY_TRAITS,
  PLATFORMS,
  PRICE_RANGE,
  WizardAnswers,
} from "@/lib/schemas";
import { useRupaStore } from "@/lib/store";
import {
  AGE_LABEL,
  AREA_LABEL,
  exampleDraft,
  GENDER_LABEL,
  isStepValid,
  LANGUAGE_LABEL,
  MOOD_CARD,
  PLATFORM_LABEL,
  PRICE_LABEL,
  SEGMENT_LABEL,
  STEPS,
  toAnswers,
  type WizardDraft,
} from "@/lib/wizard";
import { ColorStep } from "./ColorStep";
import { ConceptsLoading } from "./ConceptsLoading";
import { Chip, FieldLabel, inputClass, OptionCard } from "./controls";

const MIN_LOADING_MS = 1500;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const toggle = <T,>(arr: readonly T[], v: T): T[] => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
const LIMIT = {
  businessName: WizardAnswers.shape.businessName.maxLength ?? 80,
  mainProduct: WizardAnswers.shape.mainProduct.maxLength ?? 200,
  differentiator: WizardAnswers.shape.differentiator.maxLength ?? 300,
};

type Phase = { kind: "form" } | { kind: "loading" } | { kind: "error"; message: string };

export function Wizard() {
  const router = useRouter();
  const draft = useRupaStore((s) => s.wizardDraft);
  const step = useRupaStore((s) => s.wizardStep);
  const setDraft = useRupaStore((s) => s.setWizardDraft);
  const setStep = useRupaStore((s) => s.setWizardStep);
  const resetWizard = useRupaStore((s) => s.resetWizard);
  const setConcepts = useRupaStore((s) => s.setConcepts);

  const [phase, setPhase] = useState<Phase>({ kind: "form" });
  const abortRef = useRef<AbortController | null>(null);

  const total = STEPS.length;
  const current = STEPS[step] ?? STEPS[0];
  const valid = isStepValid(step, draft);
  const isLast = step === total - 1;

  function next() {
    if (!valid) return;
    if (isLast) void submit();
    else setStep(step + 1);
  }
  function back() {
    if (step > 0) setStep(step - 1);
  }

  async function submit() {
    const parsed = toAnswers(draft);
    if (!parsed.success) {
      // Lompat ke langkah pertama yang belum lengkap.
      const firstBad = STEPS.findIndex((_, i) => !isStepValid(i, draft));
      setStep(firstBad === -1 ? 0 : firstBad);
      return;
    }
    const answers = parsed.data;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setPhase({ kind: "loading" });
    try {
      const [res] = await Promise.all([fetchConcepts(answers, ctrl.signal), sleep(MIN_LOADING_MS)]);
      setConcepts({
        answers,
        data: res.data,
        source: res.source,
        model: res.model,
        fallbackReason: res.fallbackReason,
        createdAt: new Date().toISOString(),
      });
      router.push("/concepts");
    } catch (e) {
      if (ctrl.signal.aborted) return;
      setPhase({
        kind: "error",
        message: e instanceof FriendlyError ? e.message : "Maaf, ada yang tidak beres. Coba lagi sebentar lagi.",
      });
    }
  }

  function useExample() {
    const parsed = toAnswers(draft);
    if (!parsed.success) return;
    const ex = exampleConcepts(parsed.data);
    setConcepts({ answers: parsed.data, ...ex, createdAt: new Date().toISOString() });
    router.push("/concepts");
  }

  function cancel() {
    abortRef.current?.abort();
    setPhase({ kind: "form" });
  }

  function fillExample() {
    setDraft(exampleDraft());
    setStep(total - 1);
  }

  if (phase.kind === "loading") return <ConceptsLoading businessName={draft.businessName} onCancel={cancel} />;

  if (phase.kind === "error") {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center gap-6 px-4 py-12 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <TriangleExclamationPoint className="size-8" aria-hidden />
        </span>
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold">Konsepnya belum berhasil dibuat</h1>
          <p className="text-muted-foreground">{phase.message}</p>
          <p className="text-sm text-muted-foreground">Jawabanmu aman tersimpan. Kamu bisa coba lagi, atau lihat dulu hasil contoh.</p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
          <Button size="lg" className="h-12 px-5 text-base" onClick={() => void submit()}>
            <RefreshCw /> Coba lagi
          </Button>
          <Button size="lg" variant="outline" className="h-12 px-5 text-base" onClick={useExample}>
            <Sparkles /> Pakai contoh
          </Button>
        </div>
        <button type="button" onClick={() => setPhase({ kind: "form" })} className="min-h-11 px-3 text-sm text-muted-foreground underline-offset-4 hover:underline">
          Kembali ke pertanyaan
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col overflow-x-clip px-4 pt-4 pb-28 sm:pt-8">
      {/* Kepala: progres */}
      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 text-sm">
          <Link href="/" className="inline-flex min-h-11 items-center font-bold tracking-[0.2em]">
            RUPA
          </Link>
          <span className="text-muted-foreground">
            Langkah {step + 1} dari {total}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step + 1} aria-label="Progres wizard">
          <div className="h-full rounded-full bg-foreground transition-[width] duration-300" style={{ width: `${((step + 1) / total) * 100}%` }} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={fillExample} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-amber-700 hover:bg-amber-50">
            <Wand className="size-4" aria-hidden /> Isi dengan contoh “Kopi Senja”
          </button>
          <ImportBrandButton />
          {(step > 0 || draft.businessName) && (
            <button type="button" onClick={resetWizard} className="min-h-11 rounded-lg px-2 text-sm text-muted-foreground hover:bg-muted">
              Mulai dari awal
            </button>
          )}
        </div>
      </header>

      {/* Pertanyaan */}
      <section key={current.id} className="mt-6 flex flex-col gap-6 animate-in fade-in slide-in-from-right-4 duration-300">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl leading-tight font-bold tracking-tight sm:text-3xl">{current.title}</h1>
          <p className="text-muted-foreground">{current.hint}</p>
        </div>
        <StepBody stepId={current.id} draft={draft} setDraft={setDraft} onEnter={next} />
      </section>

      {/* Navigasi bawah (lengket di mobile) */}
      <nav className="fixed inset-x-0 bottom-0 z-10 border-t bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
          <Button variant="outline" size="lg" className="h-12 px-4 text-base" onClick={back} disabled={step === 0} aria-label="Kembali">
            <ArrowLeft /> <span className="max-sm:sr-only">Kembali</span>
          </Button>
          {current.id === "color" && !draft.baseColorHex && (
            <Button variant="ghost" size="lg" className="h-12 px-4 text-base" onClick={() => setStep(step + 1)}>
              Lewati
            </Button>
          )}
          {current.id === "inspiration" && !draft.inspiration.trim() && (
            <Button variant="ghost" size="lg" className="h-12 px-4 text-base" onClick={() => setStep(step + 1)}>
              Lewati
            </Button>
          )}
          <Button size="lg" className="ml-auto h-12 flex-1 px-5 text-base sm:flex-none" onClick={next} disabled={!valid}>
            {isLast ? (
              <>
                <Sparkles /> Buat 3 konsep
              </>
            ) : (
              <>
                Lanjut <ArrowRight />
              </>
            )}
          </Button>
        </div>
      </nav>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Isi tiap langkah
// ---------------------------------------------------------------------------
type BodyProps = {
  stepId: (typeof STEPS)[number]["id"];
  draft: WizardDraft;
  setDraft: (p: Partial<WizardDraft> | ((d: WizardDraft) => WizardDraft)) => void;
  onEnter: () => void;
};

function Counter({ value, max }: { value: string; max: number }) {
  return (
    <>
      {value.length}/{max}
    </>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function StepBody({ stepId, draft, setDraft, onEnter }: BodyProps) {
  const enter = (e: KeyboardEvent) => {
    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      onEnter();
    }
  };

  switch (stepId) {
    case "name":
      return (
        <div>
          <FieldLabel htmlFor="businessName" extra={<Counter value={draft.businessName} max={LIMIT.businessName} />}>
            Nama usaha
          </FieldLabel>
          <input
            id="businessName"
            autoFocus
            maxLength={LIMIT.businessName}
            className={`${inputClass} h-12`}
            placeholder="Contoh: Kopi Senja"
            value={draft.businessName}
            onChange={(e) => setDraft({ businessName: e.target.value })}
            onKeyDown={enter}
          />
        </div>
      );

    case "product":
      return (
        <div className="flex flex-col gap-6">
          <div>
            <FieldLabel htmlFor="mainProduct" extra={<Counter value={draft.mainProduct} max={LIMIT.mainProduct} />}>
              Produk utama
            </FieldLabel>
            <textarea
              id="mainProduct"
              autoFocus
              rows={3}
              maxLength={LIMIT.mainProduct}
              className={`${inputClass} py-3`}
              placeholder="Contoh: kopi susu gula aren literan dan es kopi botolan 250 ml"
              value={draft.mainProduct}
              onChange={(e) => setDraft({ mainProduct: e.target.value })}
            />
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Kisaran harga</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {PRICE_RANGE.map((p) => (
                <OptionCard key={p} selected={draft.priceRange === p} onClick={() => setDraft({ priceRange: p })}>
                  <span className="font-semibold">{PRICE_LABEL[p].label}</span>
                  <span className="mt-1 pr-6 text-sm text-muted-foreground">{PRICE_LABEL[p].note}</span>
                </OptionCard>
              ))}
            </div>
          </fieldset>
        </div>
      );

    case "audience": {
      const a = draft.audience;
      const setA = (patch: Partial<WizardDraft["audience"]>) => setDraft((d) => ({ ...d, audience: { ...d.audience, ...patch } }));
      return (
        <div className="flex flex-col gap-6">
          <Group label="Usia (boleh lebih dari satu)">
            {AUDIENCE_AGES.map((v) => (
              <Chip key={v} selected={a.ages.includes(v)} onClick={() => setA({ ages: toggle(a.ages, v) })}>
                {AGE_LABEL[v]}
              </Chip>
            ))}
          </Group>
          <Group label="Jenis kelamin">
            {AUDIENCE_GENDER.map((v) => (
              <Chip key={v} selected={a.gender === v} onClick={() => setA({ gender: v })}>
                {GENDER_LABEL[v]}
              </Chip>
            ))}
          </Group>
          <Group label="Tinggal di">
            {AUDIENCE_AREA.map((v) => (
              <Chip key={v} selected={a.area === v} onClick={() => setA({ area: v })}>
                {AREA_LABEL[v]}
              </Chip>
            ))}
          </Group>
          <Group label="Kelompok (boleh lebih dari satu)">
            {AUDIENCE_SEGMENTS.map((v) => (
              <Chip key={v} selected={a.segments.includes(v)} onClick={() => setA({ segments: toggle(a.segments, v) })}>
                {SEGMENT_LABEL[v]}
              </Chip>
            ))}
          </Group>
        </div>
      );
    }

    case "personality": {
      const chosen = draft.personality;
      const full = chosen.length >= 3;
      return (
        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium" aria-live="polite">
            {chosen.length}/3 dipilih{full ? " — ketuk sifat yang terpilih untuk membatalkannya" : ""}
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {PERSONALITY_TRAITS.map((t) => {
              const sel = chosen.includes(t);
              return (
                <OptionCard
                  key={t}
                  selected={sel}
                  disabled={!sel && full}
                  onClick={() => setDraft({ personality: toggle(chosen, t) })}
                  className="items-center justify-center py-5 text-center"
                >
                  <span className="font-semibold">{t}</span>
                </OptionCard>
              );
            })}
          </div>
        </div>
      );
    }

    case "mood":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          {MOOD.map((m) => {
            const pal = buildPalette(MOOD_CARD[m].sampleHex, m);
            const fonts = MOOD_FONT_PAIRS[m];
            return (
              <OptionCard key={m} selected={draft.mood === m} onClick={() => setDraft({ mood: m })} bare className="gap-3 overflow-hidden">
                {/* "gambar" kartu: palet + contoh huruf, dirender kode */}
                <div className="relative flex h-24 w-full items-end overflow-hidden" style={{ background: pal.neutralLight }}>
                  <span className="absolute -top-6 -right-4 size-24 rounded-full" style={{ background: pal.secondary }} />
                  <span className="absolute top-8 right-16 size-10 rounded-full" style={{ background: pal.accent }} />
                  <span
                    className="relative px-4 pb-2 text-4xl leading-none"
                    style={{ fontFamily: fontVar(fonts.heading), color: pal.primary, fontWeight: fonts.heading === "Bebas Neue" ? 400 : 700 }}
                  >
                    Aa
                  </span>
                  <div className="absolute bottom-0 left-0 flex h-1.5 w-full">
                    {[pal.primary, pal.secondary, pal.accent, pal.neutralDark].map((c, i) => (
                      <span key={i} className="flex-1" style={{ background: c }} />
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-1 px-4 pb-4">
                  <span className="font-semibold">{m}</span>
                  <span className="text-sm text-muted-foreground" style={{ fontFamily: fontVar(fonts.body) }}>
                    {MOOD_CARD[m].desc}
                  </span>
                </div>
              </OptionCard>
            );
          })}
        </div>
      );

    case "color":
      return <ColorStep value={draft.baseColorHex} onChange={(hex) => setDraft({ baseColorHex: hex })} />;

    case "inspiration":
      return (
        <div>
          <FieldLabel htmlFor="inspiration" extra={<Counter value={draft.inspiration} max={300} />}>
            Brand idola atau pesaing (opsional)
          </FieldLabel>
          <textarea
            id="inspiration"
            autoFocus
            rows={4}
            maxLength={300}
            className={`${inputClass} py-3`}
            placeholder="Contoh: suka gaya kedai kopi kekinian, tapi ingin lebih personal"
            value={draft.inspiration}
            onChange={(e) => setDraft({ inspiration: e.target.value })}
          />
        </div>
      );

    case "language":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          {LANGUAGE_STYLE.map((l) => (
            <OptionCard key={l} selected={draft.language === l} onClick={() => setDraft({ language: l })}>
              <span className="font-semibold">{LANGUAGE_LABEL[l].label}</span>
              <span className="mt-1 pr-6 text-sm text-muted-foreground">{LANGUAGE_LABEL[l].example}</span>
            </OptionCard>
          ))}
        </div>
      );

    case "platforms":
      return (
        <div className="grid grid-cols-2 gap-3">
          {PLATFORMS.map((p) => (
            <OptionCard
              key={p}
              selected={draft.platforms.includes(p)}
              onClick={() => setDraft({ platforms: toggle(draft.platforms, p) })}
              className="justify-center py-5"
            >
              <span className="font-semibold">{PLATFORM_LABEL[p]}</span>
            </OptionCard>
          ))}
        </div>
      );

    case "differentiator":
      return (
        <div>
          <FieldLabel htmlFor="differentiator" extra={<Counter value={draft.differentiator} max={LIMIT.differentiator} />}>
            Pembeda produkmu
          </FieldLabel>
          <textarea
            id="differentiator"
            autoFocus
            rows={4}
            maxLength={LIMIT.differentiator}
            className={`${inputClass} py-3`}
            placeholder="Contoh: gula aren asli dari petani Banjarnegara, kopi diseduh tiap pagi"
            value={draft.differentiator}
            onChange={(e) => setDraft({ differentiator: e.target.value })}
          />
        </div>
      );
  }
}
