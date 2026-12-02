"use client";

// Naskah Video (S9): naskah siap rekam dengan HP. AI hanya menyarankan isi (1 panggilan /api/script, 2 kredit,
// dipotong di client SETELAH hasil live/mock berhasil; hasil fallback tampil sebagai contoh dan GRATIS).
// Waktu tiap adegan, cek aturan, dan berkas .md dibuat KODE. Saran audio = jenis/suasana dari daftar kurasi, bukan judul lagu.
// Tidak membuat video. Panggilan AI hanya dari klik, tidak pernah dari useEffect.
import { ArrowLeft, Check, CircleCheck, Copy, Download, Film, Loader2, Music2, Sparkles, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { downloadText } from "@/components/brand/ExportMenu";
import { NoBrand } from "@/components/brand/NoBrand";
import { SourceBanner } from "@/components/brand/SourceBanner";
import { Button } from "@/components/ui/button";
import { Chip, FieldLabel, inputClass } from "@/components/wizard/controls";
import { FriendlyError } from "@/lib/brand-client";
import { FORMAT_LABEL, GOAL_INFO, GOALS, IdeaBrief, PLATFORM_LABEL, type Goal, type Platform } from "@/lib/content";
import { CREDIT_COST } from "@/lib/credits";
import { ensureCredits } from "@/lib/credits-gate";
import { loadLastIdeas, type SavedIdeas } from "@/lib/poster";
import type { AiSource, VideoScript } from "@/lib/schemas";
import { useRupaStore, type StoredBrand } from "@/lib/store";
import { fetchScript } from "@/lib/studio-client";
import {
  AUDIO_TIP,
  audioLabel,
  checkScript,
  formatRange,
  loadLastScript,
  saveLastScript,
  sceneTimeline,
  scriptFilename,
  toScriptMarkdown,
  SCRIPT_MAX_SEC,
  SCRIPT_MIN_SEC,
  type SavedScript,
} from "@/lib/video";

const friendly = (e: unknown) => (e instanceof FriendlyError ? e.message : "Maaf, ada gangguan. Coba lagi.");
const isAbort = (e: unknown) => e instanceof DOMException && e.name === "AbortError";
const VIDEO_FORMATS = new Set(["reels", "tiktok_video", "story", "live"]);

// ---------------------------------------------------------------------------
export function VideoStudio() {
  const brands = useRupaStore((s) => s.brands);
  const activeId = useRupaStore((s) => s.activeBrandId);
  const setActive = useRupaStore((s) => s.setActiveBrand);
  const list = useMemo(() => Object.values(brands).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [brands]);
  const brand = (activeId && brands[activeId]) || list[0];
  // ?idea=N dari tombol "Buat naskah video" di Studio Konten.
  const ideaParam = useSearchParams().get("idea");

  if (!brand) {
    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Buat Brand Kit dulu</h1>
        <p className="text-muted-foreground">Naskah video ditulis dengan nada, gaya bahasa, dan kata-kata brand-mu.</p>
        <NoBrand />
      </div>
    );
  }
  return <Studio key={brand.id} brand={brand} brandOptions={list} onPickBrand={setActive} ideaParam={ideaParam} />;
}

// ---------------------------------------------------------------------------
function Studio({ brand, brandOptions, onPickBrand, ideaParam }: { brand: StoredBrand; brandOptions: StoredBrand[]; onPickBrand: (id: string) => void; ideaParam: string | null }) {
  const credits = useRupaStore((s) => s.credits);

  const [saved] = useState<SavedIdeas | null>(() => loadLastIdeas(brand.id));
  const [last] = useState<SavedScript | null>(() => loadLastScript(brand.id));
  const [init] = useState(() => {
    const q = ideaParam === null ? NaN : Number(ideaParam);
    const fromUrl = saved && Number.isInteger(q) && q >= 0 && q < saved.ideas.length ? q : null;
    return { idea: fromUrl, mode: saved ? ("idea" as const) : ("manual" as const) };
  });

  const [sourceMode, setSourceMode] = useState<"idea" | "manual">(init.mode);
  const [ideaIndex, setIdeaIndex] = useState<number>(init.idea ?? 0);
  const [brief, setBrief] = useState("");
  const [goal, setGoal] = useState<Goal>(() => last?.goal ?? ((GOALS as readonly string[]).includes(saved?.goal ?? "") ? (saved!.goal as Goal) : "jualan"));
  const [platform, setPlatform] = useState<Platform>(() => {
    const p = saved?.ideas[init.idea ?? 0]?.platform as Platform | undefined;
    if (p && brand.answers.platforms.includes(p)) return p;
    return last && brand.answers.platforms.includes(last.script.platform) ? last.script.platform : brand.answers.platforms[0];
  });
  const [result, setResult] = useState<{ script: VideoScript; source: AiSource; goal: Goal } | null>(
    last ? { script: last.script, source: last.source, goal: last.goal } : null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => () => abortRef.current?.abort(), []);

  const selectedIdea = sourceMode === "idea" && saved ? saved.ideas[ideaIndex] : null;
  const briefOk = sourceMode === "idea" ? !!selectedIdea : brief.trim().length >= 3;
  const noCredit = credits < CREDIT_COST.script;

  async function generate() {
    if (busy) return;
    if (!briefOk) return setError(sourceMode === "idea" ? "Pilih satu ide dulu." : "Tulis dulu tentang apa videonya (minimal 3 huruf).");
    if (!ensureCredits(CREDIT_COST.script)) return;
    setError(null);
    setBusy(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const parsed = selectedIdea ? IdeaBrief.safeParse(selectedIdea) : null;
      const res = await fetchScript(
        {
          brandKit: brand.kit,
          answers: brand.answers,
          platform,
          goal,
          idea: parsed?.success ? parsed.data : null,
          brief: brief.trim().slice(0, 300),
        },
        ctrl.signal,
      );
      if (res.source !== "fallback" && !useRupaStore.getState().spendCredits(CREDIT_COST.script)) return setError("Kreditmu habis.");
      setResult({ script: res.data, source: res.source, goal });
      // Contoh fallback (gratis) tidak boleh menimpa naskah berbayar yang tersimpan; ia hanya tampil di halaman.
      if (res.source !== "fallback") saveLastScript({ brandId: brand.id, savedAt: new Date().toISOString(), source: res.source, goal, script: res.data });
    } catch (e) {
      if (!isAbort(e)) setError(friendly(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 sm:py-8">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <Link href={`/brand/${brand.id}`} className="inline-flex min-h-11 items-center gap-1 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" aria-hidden /> Kembali ke editor
          </Link>
          <Link href="/brands" className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            Semua Brand Kit
          </Link>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Naskah Video</h1>
            <p className="text-sm text-muted-foreground">Naskah {SCRIPT_MIN_SEC}–{SCRIPT_MAX_SEC} detik yang bisa langsung direkam dengan HP. IGEN menulis naskahnya, bukan membuat videonya.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {brandOptions.length > 1 && (
              <label className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">Brand</span>
                <select value={brand.id} onChange={(e) => onPickBrand(e.target.value)} className={`${inputClass} h-10 w-auto min-w-36 py-0 text-sm`} aria-label="Pilih brand">
                  {brandOptions.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>
      </header>

      {/* ----------------------------------------------------------- Bahan naskah */}
      <section className="flex flex-col gap-5 rounded-2xl border bg-card p-4 sm:p-5" aria-label="Bahan naskah">
        <div>
          <FieldLabel>Video ini tentang apa?</FieldLabel>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Sumber isi video">
            <Chip selected={sourceMode === "idea"} onClick={() => saved && setSourceMode("idea")}>
              Dari ide konten
            </Chip>
            <Chip selected={sourceMode === "manual"} onClick={() => setSourceMode("manual")}>
              Tulis sendiri
            </Chip>
          </div>
        </div>

        {sourceMode === "idea" && saved && (
          <div>
            <FieldLabel extra="Dari Studio Konten">Pilih ide</FieldLabel>
            <ul className="grid gap-2 sm:grid-cols-2" data-testid="idea-list">
              {saved.ideas.map((idea, i) => (
                <li key={i}>
                  <button
                    type="button"
                    aria-pressed={ideaIndex === i}
                    onClick={() => {
                      setIdeaIndex(i);
                      const p = idea.platform as Platform;
                      if (brand.answers.platforms.includes(p)) setPlatform(p);
                    }}
                    className={`flex min-h-11 w-full flex-col items-start gap-0.5 rounded-xl border-2 p-3 text-left text-sm transition-colors ${ideaIndex === i ? "border-foreground bg-foreground/[0.03]" : "border-border hover:border-foreground/30"}`}
                  >
                    <span className="font-semibold">{idea.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {FORMAT_LABEL[idea.format as keyof typeof FORMAT_LABEL] ?? idea.format}
                      {!VIDEO_FORMATS.has(idea.format) && " · bukan format video, tetap bisa dijadikan video"} · “{idea.hook}”
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {sourceMode === "manual" && !saved && (
          <p className="rounded-xl bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
            Belum ada ide tersimpan. Kamu bisa{" "}
            <Link href="/studio/ideas" onClick={() => useRupaStore.getState().setActiveBrand(brand.id)} className="underline">
              cari ide konten dulu
            </Link>{" "}
            atau tulis sendiri di bawah.
          </p>
        )}

        <div>
          <FieldLabel htmlFor="brief" extra={sourceMode === "idea" ? "Opsional: tambahan arahan" : "Wajib"}>
            {sourceMode === "idea" ? "Catatan tambahan" : "Topik video"}
          </FieldLabel>
          <textarea
            id="brief"
            value={brief}
            onChange={(e) => setBrief(e.target.value.slice(0, 300))}
            rows={2}
            placeholder="mis. Proses bikin kopi susu dari awal sampai dikirim ke pembeli"
            className={`${inputClass} min-h-20 py-3`}
            data-testid="brief"
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <FieldLabel>Tujuan video</FieldLabel>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Tujuan video">
              {GOALS.map((g) => (
                <Chip key={g} selected={goal === g} onClick={() => setGoal(g)}>
                  {GOAL_INFO[g].label}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <FieldLabel>Platform</FieldLabel>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Platform">
              {brand.answers.platforms.map((p) => (
                <Chip key={p} selected={platform === p} onClick={() => setPlatform(p)}>
                  {PLATFORM_LABEL[p]}
                </Chip>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- Aksi */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void generate()} disabled={busy} className="h-12 gap-2 px-5 text-base" data-testid="make-script">
            {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Sparkles className="size-5" aria-hidden />}
            {busy ? "Sedang menulis naskah…" : result ? `Buat ulang naskah · ${CREDIT_COST.script} kredit` : `Buat naskah · ${CREDIT_COST.script} kredit`}
          </Button>
          {busy && (
            <Button variant="outline" onClick={() => abortRef.current?.abort()} className="h-12">
              Batal
            </Button>
          )}
          {noCredit && <span className="text-sm text-amber-800">Kreditmu habis, klik tombol untuk isi ulang.</span>}
        </div>
        {error && (
          <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950" data-testid="script-error">
            {error}
          </p>
        )}
      </div>

      {/* ----------------------------------------------------------- Hasil */}
      {result && <ScriptView brand={brand} script={result.script} source={result.source} goal={result.goal} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
function ScriptView({ brand, script, source, goal }: { brand: StoredBrand; script: VideoScript; source: AiSource; goal: Goal }) {
  const timeline = useMemo(() => sceneTimeline(script.scenes), [script]);
  const checks = useMemo(() => checkScript(script, brand.kit), [script, brand.kit]);
  const total = timeline.at(-1)?.end ?? 0;
  const [copied, setCopied] = useState<"caption" | null>(null);

  async function copyCaption() {
    const text = `${script.caption}\n\n${script.hashtags.join(" ")}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied("caption");
    setTimeout(() => setCopied(null), 2000);
  }

  function download() {
    downloadText(scriptFilename(brand.name), "text/markdown;charset=utf-8", toScriptMarkdown(script, { brandName: brand.name, goal }));
  }

  return (
    <section className="flex flex-col gap-5" aria-label="Hasil naskah" data-testid="script-result">
      <SourceBanner source={source} />
      {source === "fallback" && <p className="text-sm text-muted-foreground">Kredit tidak dipotong karena ini hanya contoh.</p>}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="rounded-full bg-muted px-2.5 py-1">{PLATFORM_LABEL[script.platform]}</span>
            <span className="rounded-full bg-muted px-2.5 py-1" data-testid="total-duration">{total} detik</span>
            <span className="rounded-full bg-muted px-2.5 py-1">{script.scenes.length} adegan</span>
          </p>
          <h2 className="mt-2 flex items-center gap-2 text-xl font-bold" data-testid="script-title">
            <Film className="size-5 shrink-0 text-muted-foreground" aria-hidden /> {script.title}
          </h2>
        </div>
        <Button onClick={download} className="h-12 gap-2 px-5 text-base" data-testid="download-md">
          <Download className="size-5" aria-hidden /> Unduh naskah (.md)
        </Button>
      </div>

      <blockquote className="rounded-xl bg-amber-50 px-4 py-3 text-amber-950" data-testid="hook">
        <span className="block text-xs font-semibold text-amber-800">Hook (detik 0–{timeline[0]?.end ?? 3})</span>“{script.hook}”
      </blockquote>

      {/* Tabel storyboard: tabel sungguhan di layar lebar, kartu bertumpuk di HP (tanpa scroll horizontal) */}
      <div role="table" aria-label="Storyboard" className="rounded-2xl border bg-card" data-testid="storyboard">
        <div role="row" className="hidden grid-cols-[3rem_6.5rem_1fr_1fr_1fr] gap-3 border-b bg-muted/40 px-4 py-2 text-xs font-semibold text-muted-foreground sm:grid">
          <span role="columnheader">No</span>
          <span role="columnheader">Detik</span>
          <span role="columnheader">Shot</span>
          <span role="columnheader">Teks layar</span>
          <span role="columnheader">Voice over</span>
        </div>
        {script.scenes.map((sc, i) => (
          <div
            key={i}
            role="row"
            className="grid gap-2 border-b px-4 py-3 text-sm last:border-b-0 sm:grid-cols-[3rem_6.5rem_1fr_1fr_1fr] sm:gap-3"
            data-scene={i + 1}
          >
            <div role="cell" className="font-semibold">
              <span className="sm:hidden">Adegan </span>
              {i + 1}
            </div>
            <div role="cell" className="text-muted-foreground tabular-nums">
              {formatRange(timeline[i])}
            </div>
            <Cell label="Shot">{sc.visual}</Cell>
            <Cell label="Teks layar">{sc.onScreenText}</Cell>
            <Cell label="Voice over">{sc.voiceOver}</Cell>
          </div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-2 rounded-2xl border bg-card p-4" data-testid="cta">
          <h3 className="text-sm font-semibold">Ajakan di akhir (CTA)</h3>
          <p className="text-sm">{script.cta}</p>
        </div>
        <div className="flex flex-col gap-2 rounded-2xl border bg-card p-4" data-testid="audio">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Music2 className="size-4" aria-hidden /> Saran audio (jenis &amp; suasana)
          </h3>
          <p className="text-sm font-medium">{audioLabel(script.audio)}</p>
          <p className="text-xs text-muted-foreground">{AUDIO_TIP}</p>
        </div>
      </div>

      <div className="flex flex-col gap-2 rounded-2xl border bg-card p-4" data-testid="caption">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Caption untuk diposting</h3>
          <Button variant="outline" onClick={() => void copyCaption()} className="h-10 gap-2 px-3 text-sm" data-testid="copy-caption">
            {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            {copied ? "Tersalin" : "Salin"}
          </Button>
        </div>
        <p className="text-sm whitespace-pre-wrap">{script.caption}</p>
        <p className="text-sm text-muted-foreground">{script.hashtags.join(" ")}</p>
      </div>

      <div className="flex flex-col gap-2 rounded-2xl border bg-card p-4" data-testid="checks">
        <h3 className="text-sm font-semibold">Cek otomatis oleh IGEN</h3>
        <ul className="flex flex-col gap-2">
          {checks.map((c) => (
            <li key={c.key} className="flex items-start gap-2 text-sm" data-check={c.key} data-ok={c.ok}>
              {c.ok ? (
                <CircleCheck className="mt-0.5 size-4 shrink-0 text-emerald-700" aria-label="Lolos" />
              ) : (
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-700" aria-label="Perlu dicek" />
              )}
              <span>
                <span className="font-medium">{c.label}.</span> <span className="text-muted-foreground">{c.note}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">Kecepatan bicara dan batas kata adalah perkiraan IGEN, bukan aturan platform.</p>
      </div>
    </section>
  );
}

function Cell({ label, children }: { label: string; children: string }) {
  return (
    <div role="cell" className="min-w-0 break-words">
      <span className="block text-xs font-semibold text-muted-foreground sm:hidden">{label}</span>
      {children || <span className="text-muted-foreground">—</span>}
    </div>
  );
}
