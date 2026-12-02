"use client";

// Poster Studio (S8): 3 poster berdampingan, identitas brand sama, isi beda.
// Poster dirender KODE (3 template React → PNG lewat posterToPng S1). AI hanya mengusulkan teks:
// "Buat 3 variasi" = 1 panggilan /api/caption mode headlineVariants (1 kredit, dipotong di client SETELAH hasil live/mock berhasil;
// hasil fallback tampil sebagai contoh dan GRATIS). Tanpa foto → latar grafis dari palet. Tanpa model gambar (kuota free 0).
import { ArrowLeft, Check, Copy, Download, ImagePlus, Loader2, Sparkles, Trash2, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NoBrand } from "@/components/brand/NoBrand";
import { SourceBanner } from "@/components/brand/SourceBanner";
import { readImageFile, ImageError } from "@/components/poster/image";
import { PosterView } from "@/components/poster/PosterView";
import { downloadDataUrl, posterToPng } from "@/components/poster/exportPng";
import type { PosterSize } from "@/components/poster/PosterCanvas";
import type { PosterBrand } from "@/components/poster/shared";
import { Button } from "@/components/ui/button";
import { Chip, FieldLabel, inputClass } from "@/components/wizard/controls";
import { FriendlyError } from "@/lib/brand-client";
import { GOAL_INFO, GOALS, IdeaBrief, PLATFORM_LABEL, type Goal, type Platform } from "@/lib/content";
import { CREDIT_COST, needsPosterWatermark, PLANS } from "@/lib/credits";
import { ensureCredits } from "@/lib/credits-gate";
import {
  buildImagePrompt,
  cleanVariant,
  defaultTexts,
  loadLastIdeas,
  POSTER_TEMPLATES,
  posterFilename,
  TEMPLATE_INFO,
  templatesFor,
  type PosterField,
  type PosterTemplate,
  type PosterText,
  type SavedIdeas,
  type TemplateMode,
} from "@/lib/poster";
import type { AiSource } from "@/lib/schemas";
import { fetchHeadlines } from "@/lib/studio-client";
import { useRupaStore, type StoredBrand } from "@/lib/store";

const friendly = (e: unknown) => (e instanceof FriendlyError ? e.message : "Maaf, ada gangguan. Coba lagi.");
const isAbort = (e: unknown) => e instanceof DOMException && e.name === "AbortError";

type Texts = [PosterText, PosterText, PosterText];
type TextOrigin = { kind: "default" } | { kind: "ai"; source: AiSource };

// ---------------------------------------------------------------------------
export function PosterStudio() {
  const brands = useRupaStore((s) => s.brands);
  const activeId = useRupaStore((s) => s.activeBrandId);
  const setActive = useRupaStore((s) => s.setActiveBrand);
  const list = useMemo(() => Object.values(brands).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [brands]);
  const brand = (activeId && brands[activeId]) || list[0];
  // ?idea=N dari tombol "Buat poster" di Studio Konten. useSearchParams (bukan window.location) karena URL
  // belum tentu sudah berubah saat render pertama pada navigasi sisi-klien.
  const ideaParam = useSearchParams().get("idea");

  if (!brand) {
    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Buat Brand Kit dulu</h1>
        <p className="text-muted-foreground">Poster dibuat dari warna, font, dan nada brand-mu, supaya semuanya terlihat satu keluarga.</p>
        <NoBrand />
      </div>
    );
  }
  return <Studio key={brand.id} brand={brand} brandOptions={list} onPickBrand={setActive} ideaParam={ideaParam} />;
}

// ---------------------------------------------------------------------------
function Studio({ brand, brandOptions, onPickBrand, ideaParam }: { brand: StoredBrand; brandOptions: StoredBrand[]; onPickBrand: (id: string) => void; ideaParam: string | null }) {
  const credits = useRupaStore((s) => s.credits);
  const plan = useRupaStore((s) => s.plan);
  const watermark = needsPosterWatermark(plan);

  const [saved] = useState<SavedIdeas | null>(() => loadLastIdeas(brand.id));
  const [init] = useState(() => {
    const q = ideaParam === null ? NaN : Number(ideaParam);
    const fromUrl = saved && Number.isInteger(q) && q >= 0 && q < saved.ideas.length ? q : null;
    return { idea: fromUrl, mode: saved ? ("idea" as const) : ("manual" as const) };
  });

  const [sourceMode, setSourceMode] = useState<"idea" | "manual">(init.mode);
  const [ideaIndex, setIdeaIndex] = useState<number>(init.idea ?? 0);
  const [brief, setBrief] = useState("");
  const [goal, setGoal] = useState<Goal>(() => (GOALS as readonly string[]).includes(saved?.goal ?? "") ? (saved!.goal as Goal) : "promo");
  const [platform, setPlatform] = useState<Platform>(() => {
    const p = saved?.ideas[init.idea ?? 0]?.platform as Platform | undefined;
    return p && brand.answers.platforms.includes(p) ? p : brand.answers.platforms[0];
  });
  const [templateMode, setTemplateMode] = useState<TemplateMode>("mix");
  const [size, setSize] = useState<PosterSize>("feed");
  const [productImage, setProductImage] = useState<string | null>(null);
  const [logo, setLogo] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [texts, setTexts] = useState<Texts>(() => defaultTexts(brand.kit, brand.answers));
  const [origin, setOrigin] = useState<TextOrigin>({ kind: "default" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => () => abortRef.current?.abort(), []);

  const posterBrand: PosterBrand = useMemo(
    () => ({ name: brand.name, headingFont: brand.kit.visual.headingFont, bodyFont: brand.kit.visual.bodyFont }),
    [brand.name, brand.kit.visual.headingFont, brand.kit.visual.bodyFont],
  );
  const templates = templatesFor(templateMode);
  const noCredit = credits < CREDIT_COST.headlines;

  const selectedIdea = sourceMode === "idea" && saved ? saved.ideas[ideaIndex] : null;
  const topic = selectedIdea ? [selectedIdea.title, brief.trim()].filter(Boolean).join(" — ") : brief.trim();
  const briefOk = sourceMode === "idea" ? !!selectedIdea : brief.trim().length >= 3;

  async function pickImage(file: File | undefined, kind: "product" | "logo") {
    if (!file) return;
    setImageError(null);
    try {
      if (kind === "product") setProductImage(await readImageFile(file, { maxDim: 1600 }));
      else setLogo(await readImageFile(file, { maxDim: 600, keepAlpha: true }));
    } catch (e) {
      setImageError(e instanceof ImageError ? e.message : "Gambar belum bisa dibaca. Coba berkas lain.");
    }
  }

  async function makeVariants() {
    if (busy) return;
    if (!briefOk) return setError(sourceMode === "idea" ? "Pilih satu ide dulu." : "Tulis dulu tentang apa posternya (minimal 3 huruf).");
    if (!ensureCredits(CREDIT_COST.headlines)) return;
    setError(null);
    setBusy(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const parsed = selectedIdea ? IdeaBrief.safeParse(selectedIdea) : null;
      const res = await fetchHeadlines(
        {
          brandKit: brand.kit,
          answers: brand.answers,
          platform,
          goal,
          idea: parsed?.success ? parsed.data : null,
          brief: (parsed?.success ? brief.trim() : topic).slice(0, 300),
        },
        ctrl.signal,
      );
      const variants = res.data.variants.slice(0, 3).map(cleanVariant);
      if (variants.length < 3) throw new FriendlyError("AI hanya memberi sebagian variasi. Coba lagi.");
      if (res.source !== "fallback" && !useRupaStore.getState().spendCredits(CREDIT_COST.headlines)) return setError("Kreditmu habis.");
      setTexts(variants as Texts);
      setOrigin({ kind: "ai", source: res.source });
    } catch (e) {
      if (!isAbort(e)) setError(friendly(e));
    } finally {
      setBusy(false);
    }
  }

  const setField = useCallback((index: number, field: PosterField, value: string) => {
    setTexts((cur) => cur.map((t, i) => (i === index ? { ...t, [field]: value } : t)) as Texts);
  }, []);

  const imagePrompt = useMemo(
    () => buildImagePrompt({ name: brand.name, mainProduct: brand.answers.mainProduct, kit: brand.kit, size, topic }),
    [brand, size, topic],
  );
  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(imagePrompt);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = imagePrompt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
            <h1 className="text-2xl font-bold tracking-tight">Poster Studio</h1>
            <p className="text-sm text-muted-foreground">3 poster dengan warna, font, dan gaya yang sama persis. Isinya beda-beda.</p>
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

      {/* ----------------------------------------------------------- Isi poster */}
      <section className="flex flex-col gap-5 rounded-2xl border bg-card p-4 sm:p-5" aria-label="Isi poster">
        <div>
          <FieldLabel>Poster ini tentang apa?</FieldLabel>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Sumber isi poster">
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
                    <span className="text-xs text-muted-foreground">“{idea.hook}”</span>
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
            {sourceMode === "idea" ? "Catatan tambahan" : "Topik poster"}
          </FieldLabel>
          <textarea
            id="brief"
            value={brief}
            onChange={(e) => setBrief(e.target.value.slice(0, 300))}
            rows={2}
            placeholder="mis. Promo kopi susu 2 botol, hari Jumat sore"
            className={`${inputClass} min-h-20 py-3`}
            data-testid="brief"
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <FieldLabel>Tujuan poster</FieldLabel>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Tujuan poster">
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

      {/* ----------------------------------------------------------- Tampilan */}
      <section className="flex flex-col gap-5 rounded-2xl border bg-card p-4 sm:p-5" aria-label="Tampilan poster">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <FieldLabel>Template</FieldLabel>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Template" data-testid="templates">
              <Chip selected={templateMode === "mix"} onClick={() => setTemplateMode("mix")}>
                Campur (3 gaya)
              </Chip>
              {POSTER_TEMPLATES.map((t) => (
                <Chip key={t} selected={templateMode === t} onClick={() => setTemplateMode(t)}>
                  {TEMPLATE_INFO[t].label}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <FieldLabel>Ukuran</FieldLabel>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Ukuran" data-testid="sizes">
              <Chip selected={size === "feed"} onClick={() => setSize("feed")}>
                Feed 1080 × 1080
              </Chip>
              <Chip selected={size === "story"} onClick={() => setSize("story")}>
                Story 1080 × 1920
              </Chip>
            </div>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <FileField
            id="product-photo"
            label="Foto produk"
            extra="Opsional. Tanpa foto, poster memakai grafis dari warna brand"
            value={productImage}
            onFile={(f) => void pickImage(f, "product")}
            onClear={() => setProductImage(null)}
          />
          <FileField
            id="logo-file"
            label="Logo"
            extra="Opsional. Tanpa logo, nama brand dipakai sebagai logo"
            value={logo}
            onFile={(f) => void pickImage(f, "logo")}
            onClear={() => setLogo(null)}
            contain
          />
        </div>
        {imageError && (
          <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950">
            {imageError}
          </p>
        )}
        <p className="text-xs text-muted-foreground">Foto dan logo hanya dipakai di halaman ini (tidak disimpan). Unggah lagi bila halaman dimuat ulang.</p>
      </section>

      {/* ----------------------------------------------------------- Aksi */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void makeVariants()} disabled={busy} className="h-12 gap-2 px-5 text-base" data-testid="make-variants">
            {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Sparkles className="size-5" aria-hidden />}
            {busy ? "Sedang membuat teks…" : `Buat 3 variasi · ${CREDIT_COST.headlines} kredit`}
          </Button>
          {busy && (
            <Button variant="outline" onClick={() => abortRef.current?.abort()} className="h-12">
              Batal
            </Button>
          )}
          {noCredit && <span className="text-sm text-amber-800">Kreditmu habis, klik tombol untuk isi ulang. Teks di poster tetap bisa kamu ketik sendiri.</span>}
        </div>
        {error && (
          <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950" data-testid="poster-error">
            {error}
          </p>
        )}
        {origin.kind === "ai" && <SourceBanner source={origin.source} />}
        {origin.kind === "ai" && origin.source === "fallback" && <p className="text-sm text-muted-foreground">Kredit tidak dipotong karena ini hanya contoh.</p>}
        {origin.kind === "default" && (
          <p className="text-sm text-muted-foreground" data-testid="default-note">
            Teks awal diambil dari tagline brand-mu. Tekan “Buat 3 variasi” untuk usulan teks dari AI.
          </p>
        )}
      </div>

      {/* ----------------------------------------------------------- Poster */}
      <section aria-label="Tiga poster" className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">
          Ketuk teks di poster untuk mengubahnya langsung.{" "}
          {watermark ? `Paket ${PLANS[plan].name}: poster diberi tulisan “Dibuat dengan IGEN” (hilang di Starter/Pro).` : "Poster tanpa watermark."}
        </p>
        <div className={`grid gap-6 ${size === "story" ? "sm:grid-cols-3" : "md:grid-cols-3"}`} data-testid="posters">
          {texts.map((t, i) => (
            <PosterCard
              key={`${i}-${templates[i]}-${size}`}
              index={i}
              template={templates[i]}
              size={size}
              brand={posterBrand}
              brandName={brand.name}
              palette={brand.kit.visual.palette}
              text={t}
              productImage={productImage}
              logo={logo}
              watermark={watermark}
              onChange={setField}
            />
          ))}
        </div>
      </section>

      {/* ----------------------------------------------------------- Prompt gambar AI */}
      <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:p-5" aria-label="Prompt gambar AI">
        <div>
          <h2 className="text-base font-semibold">Belum punya foto produk?</h2>
          <p className="text-sm text-muted-foreground">
            IGEN tidak membuat gambar. Salin prompt di bawah, tempel ke Gemini atau Meta AI, lalu unggah hasilnya sebagai foto produk di atas.
          </p>
        </div>
        <Button variant="outline" onClick={() => void copyPrompt()} className="h-11 gap-2 self-start px-4 text-sm" data-testid="copy-prompt">
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {copied ? "Tersalin" : "Salin prompt gambar AI"}
        </Button>
        <pre className="max-h-56 overflow-auto rounded-xl bg-muted/50 p-3 text-xs leading-relaxed whitespace-pre-wrap" data-testid="image-prompt">
          {imagePrompt}
        </pre>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
function FileField({
  id,
  label,
  extra,
  value,
  onFile,
  onClear,
  contain,
}: {
  id: string;
  label: string;
  extra: string;
  value: string | null;
  onFile: (f: File | undefined) => void;
  onClear: () => void;
  contain?: boolean;
}) {
  return (
    <div>
      <FieldLabel htmlFor={id} extra={extra}>
        {label}
      </FieldLabel>
      <div className="flex items-center gap-3">
        {value && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt={`${label} yang diunggah`} className={`size-16 shrink-0 rounded-lg border bg-muted ${contain ? "object-contain" : "object-cover"}`} />
        )}
        <label
          htmlFor={id}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border bg-background px-4 text-sm font-medium hover:bg-muted focus-within:ring-3 focus-within:ring-ring/50"
        >
          <ImagePlus className="size-4" aria-hidden /> {value ? "Ganti" : "Pilih gambar"}
          <input id={id} type="file" accept="image/*" className="sr-only" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        {value && (
          <Button variant="ghost" onClick={onClear} className="h-11 gap-1.5 px-3 text-sm" aria-label={`Hapus ${label.toLowerCase()}`}>
            <Trash2 className="size-4" aria-hidden /> Hapus
          </Button>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
function PosterCard({
  index,
  template,
  size,
  brand,
  brandName,
  palette,
  text,
  productImage,
  logo,
  watermark,
  onChange,
}: {
  index: number;
  template: PosterTemplate;
  size: PosterSize;
  brand: PosterBrand;
  brandName: string;
  palette: StoredBrand["kit"]["visual"]["palette"];
  text: PosterText;
  productImage: string | null;
  logo: string | null;
  watermark: boolean;
  onChange: (index: number, field: PosterField, value: string) => void;
}) {
  const nodeRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const onField = useCallback((field: PosterField, value: string) => onChange(index, field, value), [onChange, index]);
  const onOverflow = useCallback((f: string, o: boolean) => setOver((cur) => (cur[f] === o ? cur : { ...cur, [f]: o })), []);
  const tooLong = Object.values(over).some(Boolean);

  async function download() {
    const node = nodeRef.current;
    if (!node || busy) return;
    // Lepas fokus supaya tidak ada kursor/penanda edit yang ikut terekam di PNG.
    (document.activeElement as HTMLElement | null)?.blur?.();
    setBusy(true);
    setError(null);
    try {
      await new Promise<void>((r) => requestAnimationFrame(() => r()));
      const url = await posterToPng(node, { size });
      downloadDataUrl(url, posterFilename(brandName, index, template, size));
    } catch {
      setError("Gambar belum berhasil dibuat. Coba lagi sebentar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-3" data-poster-card data-template={template}>
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold">
          Poster {index + 1} · {TEMPLATE_INFO[template].label}
        </span>
        <span className="text-xs text-muted-foreground">{size === "feed" ? "1080 × 1080" : "1080 × 1920"}</span>
      </div>
      <div
        ref={wrapRef}
        className={`mx-auto w-full overflow-hidden rounded-xl border shadow-sm focus-within:ring-3 focus-within:ring-ring/60 ${size === "story" ? "max-w-[360px]" : "max-w-[520px]"}`}
        style={{ aspectRatio: size === "feed" ? "1 / 1" : "1080 / 1920" }}
      >
        {width > 0 && (
          <PosterView
            template={template}
            brand={brand}
            palette={palette}
            size={size}
            headline={text.headline}
            subtext={text.subtext}
            cta={text.cta}
            productImage={productImage}
            logo={logo}
            watermark={watermark}
            displayWidth={width}
            ref={nodeRef}
            onChange={onField}
            onOverflow={onOverflow}
          />
        )}
      </div>
      {tooLong && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950" data-testid="too-long">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> Teksnya terlalu panjang untuk muat. Persingkat dulu supaya tidak terpotong.
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          {error}
        </p>
      )}
      <Button onClick={() => void download()} disabled={busy || width === 0} className="h-12 w-full gap-2 text-base" data-testid={`download-${index}`}>
        {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Download className="size-5" aria-hidden />}
        {busy ? "Membuat gambar…" : "Unduh PNG"}
      </Button>
    </div>
  );
}

