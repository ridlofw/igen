"use client";

// Studio Konten (S7): pilih tujuan, platform, momen → ide konten (rank tren + ide) → "Buat caption" → caption + skor.
// Kredit (Bagian 5.2): "Set ide konten" = 1 (rank + ide dihitung SATU aksi), "Caption + skor" = 1. Hitung ulang skor = gratis.
// Dipotong di client SETELAH hasil live/mock berhasil; hasil fallback (AI gagal) ditampilkan sebagai contoh dan GRATIS.
// Panggilan AI hanya dari klik, tidak pernah dari useEffect.
import { ArrowLeft, Check, Coins, Copy, ExternalLink, Film, Image as ImageIcon, Lightbulb, Loader2, RefreshCw, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { NoBrand } from "@/components/brand/NoBrand";
import { SourceBanner } from "@/components/brand/SourceBanner";
import { ScoreCard } from "@/components/studio/ScoreCard";
import { Button } from "@/components/ui/button";
import { Chip, FieldLabel, inputClass } from "@/components/wizard/controls";
import { FriendlyError } from "@/lib/brand-client";
import {
  CAPTION_LENGTH,
  CATEGORY_LABEL,
  defaultMoment,
  FORMAT_LABEL,
  formatMomentRange,
  fullCaptionText,
  GOAL_INFO,
  GOALS,
  inferCategories,
  normalizeHashtags,
  PLATFORM_LABEL,
  sharesCategory,
  todayISO,
  upcomingMoments,
  type Goal,
  type Platform,
  type RankedTrend,
} from "@/lib/content";
import { CREDIT_COST } from "@/lib/credits";
import { BUSINESS_CATEGORIES, loadMoments, type BusinessCategory } from "@/lib/curated";
import type { AiSource, Caption, ContentIdea, ScoreResult } from "@/lib/schemas";
import { saveLastIdeas } from "@/lib/poster";
import { fetchCaption, fetchIdeas, fetchRank, fetchScore, worstSource } from "@/lib/studio-client";
import { useRupaStore, type StoredBrand } from "@/lib/store";

type IdeasResult = {
  source: AiSource;
  trends: RankedTrend[];
  ideas: ContentIdea[];
  platform: Platform;
  goal: Goal;
  momentName: string | null;
};
type CaptionState = {
  gen: number;
  ideaIndex: number;
  caption: Caption;
  captionSource: AiSource;
  score: ScoreResult | null;
  scoreSource: AiSource | null;
  scoredText: string | null;
  scoreError: string | null;
};
type Busy = "ideas" | "caption" | "rescore" | null;

const friendly = (e: unknown) => (e instanceof FriendlyError ? e.message : "Maaf, ada gangguan. Coba lagi.");
const isAbort = (e: unknown) => e instanceof DOMException && e.name === "AbortError";

// ---------------------------------------------------------------------------
export function IdeasStudio() {
  const brands = useRupaStore((s) => s.brands);
  const activeId = useRupaStore((s) => s.activeBrandId);
  const setActive = useRupaStore((s) => s.setActiveBrand);
  const list = useMemo(() => Object.values(brands).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [brands]);
  const brand = (activeId && brands[activeId]) || list[0];

  if (!brand) {
    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Buat Brand Kit dulu</h1>
        <p className="text-muted-foreground">Ide dan caption dibuat dari Brand Kit-mu, supaya suaranya tetap on-brand.</p>
        <NoBrand />
      </div>
    );
  }
  return <Studio key={brand.id} brand={brand} brandOptions={list} onPickBrand={setActive} />;
}

// ---------------------------------------------------------------------------
function Studio({ brand, brandOptions, onPickBrand }: { brand: StoredBrand; brandOptions: StoredBrand[]; onPickBrand: (id: string) => void }) {
  const credits = useRupaStore((s) => s.credits);
  const today = useMemo(() => todayISO(), []);
  const moments = useMemo(() => loadMoments(), []);
  const upcoming = useMemo(() => upcomingMoments(moments, today), [moments, today]);
  const momentNames = useMemo(() => new Set(moments.map((m) => m.nama)), [moments]);
  const [init] = useState(() => {
    const cats = inferCategories(brand.answers);
    return { cats, moment: defaultMoment(moments, cats, today)?.id ?? "" };
  });

  const [categories, setCategories] = useState<BusinessCategory[]>(init.cats);
  const [goal, setGoal] = useState<Goal>("jualan");
  const [platform, setPlatform] = useState<Platform>(brand.answers.platforms[0]);
  const [momentId, setMomentId] = useState<string>(init.moment);
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<IdeasResult | null>(null);
  const [cap, setCap] = useState<CaptionState | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const genRef = useRef(0);

  useEffect(() => () => abortRef.current?.abort(), []);

  const ctx = { brandKit: brand.kit, answers: brand.answers };
  const toggleCategory = (c: BusinessCategory) =>
    setCategories((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]));
  const effectiveCategories: BusinessCategory[] = categories.includes("umum") ? categories : [...categories, "umum"];

  function begin(kind: Exclude<Busy, null>): AbortController | null {
    if (busy) return null;
    setError(null);
    setBusy(kind);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    return ctrl;
  }

  async function runIdeas() {
    if (useRupaStore.getState().credits < CREDIT_COST.ideas) return setError("Kreditmu habis.");
    const ctrl = begin("ideas");
    if (!ctrl) return;
    try {
      const rank = await fetchRank({ ...ctx, platform, categories: effectiveCategories }, ctrl.signal);
      const trends = rank.data.trends;
      const ideas = await fetchIdeas(
        { ...ctx, platform, goal, categories: effectiveCategories, trendIds: trends.map((t) => t.id), momentId: momentId || null },
        ctrl.signal,
      );
      const source = worstSource(rank.source, ideas.source);
      if (source !== "fallback" && !useRupaStore.getState().spendCredits(CREDIT_COST.ideas)) return setError("Kreditmu habis.");
      setResult({
        source,
        trends,
        ideas: ideas.data.ideas,
        platform,
        goal,
        momentName: moments.find((m) => m.id === momentId)?.nama ?? null,
      });
      setCap(null);
      // Poster Studio (S8) membaca ide ini dari kunci localStorage terpisah (bukan state Zustand).
      saveLastIdeas({
        brandId: brand.id,
        savedAt: new Date().toISOString(),
        goal,
        ideas: ideas.data.ideas.map(({ title, hook, angle, format, trendOrMoment, platform }) => ({ title, hook, angle, format, trendOrMoment, platform })),
      });
    } catch (e) {
      if (!isAbort(e)) setError(friendly(e));
    } finally {
      setBusy(null);
    }
  }

  async function makeCaption(index: number) {
    if (!result) return;
    if (useRupaStore.getState().credits < CREDIT_COST.caption) return setError("Kreditmu habis.");
    const ctrl = begin("caption");
    if (!ctrl) return;
    const idea = result.ideas[index];
    try {
      const c = await fetchCaption(
        {
          ...ctx,
          platform: result.platform,
          goal: result.goal,
          idea: { title: idea.title, hook: idea.hook, angle: idea.angle, format: idea.format, trendOrMoment: idea.trendOrMoment },
          brief: "",
        },
        ctrl.signal,
      );
      let score: ScoreResult | null = null;
      let scoreSource: AiSource | null = null;
      let scoreError: string | null = null;
      try {
        const s = await fetchScore({ ...ctx, caption: c.data }, ctrl.signal);
        score = s.data;
        scoreSource = s.source;
      } catch (e) {
        if (isAbort(e)) throw e;
        scoreError = friendly(e);
      }
      const source = worstSource(c.source, ...(scoreSource ? [scoreSource] : []));
      // Kredit hanya dipotong bila caption DAN skor berhasil dan bukan contoh (fallback).
      if (score && source !== "fallback" && !useRupaStore.getState().spendCredits(CREDIT_COST.caption)) {
        return setError("Kreditmu habis.");
      }
      setCap({
        gen: ++genRef.current,
        ideaIndex: index,
        caption: c.data,
        captionSource: c.source,
        score,
        scoreSource,
        scoredText: score ? fullCaptionText(c.data) : null,
        scoreError,
      });
    } catch (e) {
      if (!isAbort(e)) setError(friendly(e));
    } finally {
      setBusy(null);
    }
  }

  async function rescore() {
    if (!cap) return;
    const ctrl = begin("rescore");
    if (!ctrl) return;
    try {
      const s = await fetchScore({ ...ctx, caption: cap.caption }, ctrl.signal);
      setCap((cur) =>
        cur
          ? { ...cur, score: s.data, scoreSource: s.source, scoredText: fullCaptionText(cur.caption), scoreError: null }
          : cur,
      );
    } catch (e) {
      if (!isAbort(e)) setError(friendly(e));
    } finally {
      setBusy(null);
    }
  }

  const noCredit = credits < CREDIT_COST.ideas;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 sm:py-8">
      <header className="flex flex-col gap-3">
        <Link href={`/brand/${brand.id}`} className="inline-flex min-h-11 items-center gap-1 self-start text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden /> Kembali ke editor
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Studio Konten</h1>
            <p className="text-sm text-muted-foreground">Ide, caption, dan skor kecocokan dengan brand-mu.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {brandOptions.length > 1 && (
              <label className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">Brand</span>
                <select
                  value={brand.id}
                  onChange={(e) => onPickBrand(e.target.value)}
                  className={`${inputClass} h-10 w-auto min-w-36 py-0 text-sm`}
                  aria-label="Pilih brand"
                >
                  {brandOptions.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <span className="inline-flex h-10 items-center gap-1.5 rounded-full border bg-card px-3 text-sm font-medium" data-testid="credits">
              <Coins className="size-4 text-amber-600" aria-hidden /> {credits} kredit
            </span>
          </div>
        </div>
      </header>

      {/* ---------------------------------------------------------------- Form */}
      <section className="flex flex-col gap-5 rounded-2xl border bg-card p-4 sm:p-5" aria-label="Pengaturan ide">
        <div>
          <FieldLabel>Tujuan konten</FieldLabel>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Tujuan konten" data-testid="goals">
            {GOALS.map((g) => (
              <Chip key={g} selected={goal === g} onClick={() => setGoal(g)}>
                {GOAL_INFO[g].label}
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <FieldLabel>Platform</FieldLabel>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Platform" data-testid="platforms">
            {brand.answers.platforms.map((p) => (
              <Chip key={p} selected={platform === p} onClick={() => setPlatform(p)}>
                {PLATFORM_LABEL[p]}
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <FieldLabel htmlFor="moment" extra="Default: momen terdekat yang cocok">
            Momen
          </FieldLabel>
          <select id="moment" value={momentId} onChange={(e) => setMomentId(e.target.value)} className={`${inputClass} h-12`}>
            <option value="">Tanpa momen khusus</option>
            {upcoming.map((m) => (
              <option key={m.id} value={m.id}>
                {formatMomentRange(m)} · {m.nama}
                {m.statusTanggal === "perkiraan" ? " (tanggal perkiraan)" : ""}
                {sharesCategory(m.kategoriCocok, effectiveCategories) ? " ★" : ""}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-muted-foreground">★ = cocok dengan jenis usahamu. Kalender dikurasi manual (Des 2026–Des 2027).</p>
        </div>

        <details className="group rounded-xl bg-muted/40 px-3 py-2">
          <summary className="min-h-9 cursor-pointer list-none text-sm font-medium [&::-webkit-details-marker]:hidden">
            Jenis usaha terdeteksi:{" "}
            <span className="text-muted-foreground">
              {categories.filter((c) => c !== "umum").map((c) => CATEGORY_LABEL[c]).join(", ") || "Umum"}
            </span>{" "}
            <span className="text-xs text-muted-foreground underline">ubah</span>
          </summary>
          <div className="flex flex-wrap gap-2 pt-2 pb-1">
            {BUSINESS_CATEGORIES.filter((c) => c !== "umum").map((c) => (
              <Chip key={c} selected={categories.includes(c)} onClick={() => toggleCategory(c)}>
                {CATEGORY_LABEL[c]}
              </Chip>
            ))}
          </div>
        </details>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void runIdeas()} disabled={busy !== null || noCredit} className="h-12 gap-2 px-5 text-base" data-testid="run-ideas">
            {busy === "ideas" ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Lightbulb className="size-5" aria-hidden />}
            {busy === "ideas" ? "Sedang mencari ide…" : `Cari ide konten · ${CREDIT_COST.ideas} kredit`}
          </Button>
          {noCredit && <span className="text-sm text-rose-700">Kredit habis.</span>}
        </div>
        {error && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-900">
            {error}
          </p>
        )}
      </section>

      {/* ------------------------------------------------------------- Hasil ide */}
      {result && (
        <div className="flex flex-col gap-5" data-testid="ideas-result">
          <SourceBanner source={result.source} />
          {result.source === "fallback" && (
            <p className="rounded-lg bg-muted px-3 py-2 text-sm">AI belum berhasil, jadi ini hanya contoh dan <strong>kredit tidak dipotong</strong>.</p>
          )}
          <TrendList trends={result.trends} />
          <div>
            <h2 className="mb-3 text-lg font-semibold">
              {result.ideas.length} ide untuk {PLATFORM_LABEL[result.platform]}
              {result.momentName && <span className="font-normal text-muted-foreground"> · momen {result.momentName}</span>}
            </h2>
            <ul className="grid gap-4 sm:grid-cols-2" data-testid="ideas">
              {result.ideas.map((idea, i) => (
                <IdeaCard
                  key={i}
                  idea={idea}
                  selected={cap?.ideaIndex === i}
                  refKind={momentNames.has(idea.trendOrMoment) ? "momen" : refKind(idea)}
                  busy={busy !== null}
                  noCredit={credits < CREDIT_COST.caption}
                  loading={busy === "caption"}
                  onCaption={() => void makeCaption(i)}
                  posterHref={`/studio/poster?idea=${i}`}
                  videoHref={`/studio/video?idea=${i}`}
                />
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------- Caption + skor */}
      {result && cap && (
        <CaptionPanel
          key={cap.gen}
          cap={cap}
          idea={result.ideas[cap.ideaIndex]}
          busy={busy}
          credits={credits}
          onChange={(caption) => setCap((cur) => (cur ? { ...cur, caption } : cur))}
          onRescore={() => void rescore()}
          onRegenerate={() => void makeCaption(cap.ideaIndex)}
        />
      )}
    </div>
  );
}

function refKind(idea: ContentIdea): "tren" | "evergreen" {
  return idea.trendOrMoment ? "tren" : "evergreen";
}

// ---------------------------------------------------------------------------
function TrendList({ trends }: { trends: RankedTrend[] }) {
  return (
    <section aria-label="Tren yang dipakai" className="rounded-2xl border bg-card p-4 sm:p-5">
      <h2 className="text-base font-semibold">Tren yang cocok untuk brand-mu</h2>
      <p className="mb-3 text-xs text-muted-foreground">
        5 teratas dari data tren yang dikurasi manual (per {trends[0]?.tanggalKurasi ?? "—"}), bukan data real-time. Angka kinerja di sumbernya adalah klaim platform.
      </p>
      <ol className="flex flex-col gap-2" data-testid="trends">
        {trends.map((t, i) => (
          <li key={t.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm" data-trend={t.id}>
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">{i + 1}</span>
            <span className="min-w-0 flex-1 font-medium">{t.nama}</span>
            <span className="text-xs text-muted-foreground tabular-nums">
              relevan {t.relevance}% · yakin {Math.round(t.confidence * 100)}%
            </span>
            {t.sumber[0] && (
              <a href={t.sumber[0].url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-muted-foreground underline hover:text-foreground">
                sumber <ExternalLink className="size-3" aria-hidden />
              </a>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

function IdeaCard({
  idea,
  selected,
  refKind,
  busy,
  noCredit,
  loading,
  onCaption,
  posterHref,
  videoHref,
}: {
  idea: ContentIdea;
  selected: boolean;
  refKind: "tren" | "momen" | "evergreen";
  busy: boolean;
  noCredit: boolean;
  loading: boolean;
  onCaption: () => void;
  posterHref: string;
  videoHref: string;
}) {
  return (
    <li
      className={`flex flex-col gap-3 rounded-2xl border bg-card p-4 ${selected ? "border-foreground ring-1 ring-foreground/30" : ""}`}
      data-idea
    >
      <div className="flex flex-wrap gap-1.5 text-xs font-medium">
        <span className="rounded-full bg-muted px-2.5 py-1">{FORMAT_LABEL[idea.format]}</span>
        <span className="rounded-full bg-muted px-2.5 py-1">{PLATFORM_LABEL[idea.platform]}</span>
        <span
          className={`rounded-full px-2.5 py-1 ${refKind === "evergreen" ? "bg-muted text-muted-foreground" : "bg-violet-50 text-violet-900 ring-1 ring-violet-200"}`}
          data-ref={refKind}
        >
          {refKind === "evergreen" ? "Ide evergreen" : `${refKind === "momen" ? "Momen" : "Tren"}: ${idea.trendOrMoment}`}
        </span>
      </div>
      <h3 className="text-base font-semibold">{idea.title}</h3>
      <blockquote className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-950">
        <span className="block text-xs font-semibold text-amber-800">Hook 3 detik pertama</span>“{idea.hook}”
      </blockquote>
      <p className="text-sm">{idea.angle}</p>
      <p className="text-xs text-muted-foreground">
        <strong className="font-semibold">Kenapa cocok:</strong> {idea.why}
      </p>
      <div className="mt-auto flex flex-wrap gap-2">
        <Button variant="outline" onClick={onCaption} disabled={busy || noCredit} className="h-11 gap-2 px-4 text-sm" data-testid="make-caption">
          {loading && selected ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
          Buat caption · {CREDIT_COST.caption} kredit
        </Button>
        <Link href={posterHref} className="inline-flex h-11 items-center gap-2 rounded-lg border bg-background px-4 text-sm font-medium hover:bg-muted" data-testid="make-poster">
          <ImageIcon className="size-4" aria-hidden /> Buat poster
        </Link>
        <Link href={videoHref} className="inline-flex h-11 items-center gap-2 rounded-lg border bg-background px-4 text-sm font-medium hover:bg-muted" data-testid="make-video">
          <Film className="size-4" aria-hidden /> Buat naskah video
        </Link>
      </div>
    </li>
  );
}

// ---------------------------------------------------------------------------
function CaptionPanel({
  cap,
  idea,
  busy,
  credits,
  onChange,
  onRescore,
  onRegenerate,
}: {
  cap: CaptionState;
  idea: ContentIdea;
  busy: Busy;
  credits: number;
  onChange: (c: Caption) => void;
  onRescore: () => void;
  onRegenerate: () => void;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [tagText, setTagText] = useState(cap.caption.hashtags.join(" "));
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const c = cap.caption;
  const range = CAPTION_LENGTH[c.platform];
  const len = [c.caption, c.cta].filter(Boolean).join("\n\n").trim().length;
  const stale = cap.scoredText !== null && cap.scoredText !== fullCaptionText(c);

  async function copy() {
    try {
      await navigator.clipboard.writeText(fullCaptionText(c));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard tidak tersedia: abaikan */
    }
  }

  return (
    <section ref={ref} className="flex scroll-mt-4 flex-col gap-4" aria-label="Caption dan skor" data-testid="caption-panel">
      <div>
        <h2 className="text-lg font-semibold">Caption untuk “{idea.title}”</h2>
        <p className="text-sm text-muted-foreground">Boleh kamu ubah. Setelah mengubah, tekan “Hitung ulang skor” (gratis).</p>
      </div>
      <SourceBanner source={cap.captionSource} />

      <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:p-5">
        <div>
          <FieldLabel
            htmlFor="cap-text"
            extra={
              <span className={len < range.min || len > range.max ? "text-amber-700" : ""}>
                {len} karakter · ideal {range.min}–{range.max}
              </span>
            }
          >
            Caption
          </FieldLabel>
          <textarea
            id="cap-text"
            value={c.caption}
            rows={6}
            onChange={(e) => onChange({ ...c, caption: e.target.value })}
            className={`${inputClass} resize-y py-3`}
            data-testid="caption-text"
          />
        </div>
        <div>
          <FieldLabel htmlFor="cap-cta">Ajakan (CTA)</FieldLabel>
          <input id="cap-cta" value={c.cta} onChange={(e) => onChange({ ...c, cta: e.target.value })} className={`${inputClass} h-12`} data-testid="caption-cta" />
        </div>
        <div>
          <FieldLabel htmlFor="cap-tags" extra="pisahkan dengan spasi">
            Hashtag
          </FieldLabel>
          <input
            id="cap-tags"
            value={tagText}
            onChange={(e) => {
              setTagText(e.target.value);
              onChange({ ...c, hashtags: normalizeHashtags(e.target.value.split(/\s+/)) });
            }}
            className={`${inputClass} h-12`}
            data-testid="caption-tags"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={onRescore} disabled={busy !== null} className="h-11 gap-2 px-4 text-sm" data-testid="rescore">
            {busy === "rescore" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <RefreshCw className="size-4" aria-hidden />}
            Hitung ulang skor (gratis)
          </Button>
          <Button variant="outline" onClick={onRegenerate} disabled={busy !== null || credits < CREDIT_COST.caption} className="h-11 gap-2 px-4 text-sm">
            <Sparkles className="size-4" aria-hidden /> Buat ulang caption · {CREDIT_COST.caption} kredit
          </Button>
          <Button variant="outline" onClick={() => void copy()} className="h-11 gap-2 px-4 text-sm">
            {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            {copied ? "Tersalin" : "Salin"}
          </Button>
        </div>
      </div>

      {cap.score ? (
        <>
          <SourceBanner source={cap.scoreSource} />
          <ScoreCard score={cap.score} stale={stale} />
        </>
      ) : (
        <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-950 ring-1 ring-amber-200">
          {cap.scoreError ?? "Skor belum tersedia."} Caption-nya tetap bisa dipakai; tekan “Hitung ulang skor” untuk mencoba lagi (gratis).
        </p>
      )}
    </section>
  );
}
