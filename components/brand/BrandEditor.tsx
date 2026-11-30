"use client";

// Editor Brand Kit (S4): kiri tab Strategi / Verbal / Visual / Aturan, kanan preview live + riwayat versi.
// Edit manual langsung ke store (gratis, tersimpan otomatis). Kit selalu dijaga valid terhadap BrandKit:
// tagline & kata sifat tone = 3 slot tetap, persona 1–2, hashtag ≥ 1, hex hanya ditulis jika valid.
import { ArrowLeft, Coins, FileText, Film, Image as ImageIcon, Lightbulb, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { BrandPreview } from "@/components/brand/BrandPreview";
import { ChipEditor, ListEditor, TextField } from "@/components/brand/fields";
import { FontPicker } from "@/components/brand/FontPicker";
import { PaletteEditor } from "@/components/brand/PaletteEditor";
import { RefinePanel } from "@/components/brand/RefinePanel";
import { SourceBanner } from "@/components/brand/SourceBanner";
import { VersionPanel } from "@/components/brand/VersionPanel";
import { Chip, inputClass } from "@/components/wizard/controls";
import { toHashtag } from "@/lib/refine";
import { ARCHETYPES, MOOD, PHOTO_STYLE, type BrandKit, type RefineTarget } from "@/lib/schemas";
import { useRupaStore, type StoredBrand } from "@/lib/store";

type Persona = BrandKit["strategy"]["personas"][number];

const TABS = [
  { id: "strategy", label: "Strategi" },
  { id: "verbal", label: "Verbal" },
  { id: "visual", label: "Visual" },
  { id: "rules", label: "Aturan" },
] as const;
type TabId = (typeof TABS)[number]["id"];

function Section({ title, hint, refine, brandId, children }: { title: string; hint?: string; refine?: RefineTarget; brandId: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:p-5" data-section={refine}>
      <div>
        <h3 className="text-base font-semibold">{title}</h3>
        {hint && <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
      {refine && <RefinePanel brandId={brandId} target={refine} />}
    </section>
  );
}

function useKitSetters(id: string) {
  const updateBrand = useRupaStore((s) => s.updateBrand);
  const patchGroup =
    <G extends "strategy" | "verbal" | "visual" | "rules">(group: G) =>
    (patch: Partial<BrandKit[G]>) =>
      updateBrand(id, (b) => ({ kit: { ...b.kit, [group]: { ...b.kit[group], ...patch } } }));
  return {
    strategy: patchGroup("strategy"),
    verbal: patchGroup("verbal"),
    visual: patchGroup("visual"),
    rules: patchGroup("rules"),
    mood: (mood: BrandKit["mood"]) => updateBrand(id, (b) => ({ kit: { ...b.kit, mood } })),
  };
}

// ---------------------------------------------------------------------------
// Tab
// ---------------------------------------------------------------------------
function PersonaCard({ p, index, onChange, onRemove }: { p: Persona; index: number; onChange: (p: Persona) => void; onRemove?: () => void }) {
  const set = (patch: Partial<Persona>) => onChange({ ...p, ...patch });
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-muted/30 p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">Persona {index + 1}</span>
        {onRemove && (
          <button type="button" onClick={onRemove} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground">
            <Trash2 className="size-3.5" aria-hidden /> Hapus
          </button>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <TextField label="Nama panggilan" value={p.name} onChange={(name) => set({ name })} />
        <TextField label="Usia" value={p.age} onChange={(age) => set({ age })} />
        <TextField label="Pekerjaan" value={p.occupation} onChange={(occupation) => set({ occupation })} />
      </div>
      <TextField label="Kebiasaan & gaya hidup" multiline value={p.description} onChange={(description) => set({ description })} />
      <ListEditor label="Kebutuhan" items={p.needs} onChange={(needs) => set({ needs })} max={6} addLabel="Tambah kebutuhan" />
      <ChipEditor label="Sering melihat konten di" items={p.channels} onChange={(channels) => set({ channels })} max={6} />
    </div>
  );
}

const emptyPersona = (): Persona => ({ name: "", age: "", occupation: "", description: "", needs: [""], channels: [] });

function StrategyTab({ brand }: { brand: StoredBrand }) {
  const s = brand.kit.strategy;
  const set = useKitSetters(brand.id).strategy;
  return (
    <>
      <Section brandId={brand.id} refine="positioning" title="Posisi & janji brand" hint="Untuk siapa brand-mu, dan kenapa orang memilihnya.">
        <TextField label="Posisi brand" multiline value={s.positioning} onChange={(positioning) => set({ positioning })} />
        <TextField label="Janji utama ke pembeli" multiline value={s.valueProposition} onChange={(valueProposition) => set({ valueProposition })} />
      </Section>
      <Section brandId={brand.id} refine="archetype" title="Karakter brand" hint="Kalau brand-mu tokoh, ia berperan sebagai apa.">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">Archetype</span>
          <select value={s.archetype} onChange={(e) => set({ archetype: e.target.value as typeof s.archetype })} className={`${inputClass} h-11`}>
            {ARCHETYPES.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>
        <TextField label="Alasannya" multiline value={s.archetypeReason} onChange={(archetypeReason) => set({ archetypeReason })} />
      </Section>
      <Section brandId={brand.id} refine="personas" title="Persona pembeli" hint="Gambaran 1–2 pembeli utama.">
        {s.personas.map((p, i) => (
          <PersonaCard
            key={i}
            p={p}
            index={i}
            onChange={(np) => set({ personas: s.personas.map((x, j) => (j === i ? np : x)) })}
            onRemove={s.personas.length > 1 ? () => set({ personas: s.personas.filter((_, j) => j !== i) }) : undefined}
          />
        ))}
        {s.personas.length < 2 && (
          <button
            type="button"
            onClick={() => set({ personas: [...s.personas, emptyPersona()] })}
            className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-xl border px-3 text-sm font-medium hover:bg-muted"
          >
            <Plus className="size-4" aria-hidden /> Tambah persona
          </button>
        )}
      </Section>
    </>
  );
}

function VerbalTab({ brand }: { brand: StoredBrand }) {
  const v = brand.kit.verbal;
  const set = useKitSetters(brand.id).verbal;
  return (
    <>
      <Section brandId={brand.id} refine="taglines" title="Tagline" hint="Tagline pertama tampil di poster. Ketuk “Utama” untuk memindahkannya.">
        <ListEditor
          label="Tagline"
          items={v.taglines}
          fixed
          onChange={(taglines) => set({ taglines })}
          renderPrefix={(i) =>
            i === 0 ? (
              <span className="w-16 shrink-0 rounded-full bg-foreground px-2 py-1 text-center text-xs font-semibold text-background">Utama</span>
            ) : (
              <button
                type="button"
                onClick={() => set({ taglines: [v.taglines[i], ...v.taglines.filter((_, j) => j !== i)] })}
                className="min-h-9 w-16 shrink-0 rounded-full border px-2 text-xs text-muted-foreground hover:bg-muted"
                aria-label={`Jadikan tagline ${i + 1} utama`}
              >
                Utama?
              </button>
            )
          }
        />
      </Section>
      <Section brandId={brand.id} refine="tone" title="Nada bicara" hint="3 kata sifat cara brand-mu berbicara.">
        <ListEditor label="Kata sifat" items={v.toneAdjectives} fixed onChange={(toneAdjectives) => set({ toneAdjectives })} />
        <TextField label="Penjelasan" multiline value={v.toneExplanation} onChange={(toneExplanation) => set({ toneExplanation })} />
      </Section>
      <Section brandId={brand.id} refine="words" title="Kata yang dipakai & dihindari">
        <ChipEditor label="Dianjurkan" tone="good" items={v.wordsToUse} onChange={(wordsToUse) => set({ wordsToUse })} />
        <ChipEditor label="Dihindari" tone="bad" items={v.wordsToAvoid} onChange={(wordsToAvoid) => set({ wordsToAvoid })} />
      </Section>
      <Section brandId={brand.id} refine="hashtags" title="Hashtag" hint="Hashtag pertama adalah hashtag brand.">
        <ChipEditor
          label="Hashtag"
          items={v.hashtags}
          min={1}
          max={15}
          normalize={toHashtag}
          placeholder="#hashtag lalu Enter"
          lockedFirst="brand"
          onChange={(hashtags) => set({ hashtags })}
        />
      </Section>
      <Section brandId={brand.id} refine="examples" title="Contoh kalimat">
        <ListEditor label="✅ Sesuai nada brand" items={v.doExamples} onChange={(doExamples) => set({ doExamples })} addLabel="Tambah contoh" />
        <ListEditor label="❌ Tidak sesuai" items={v.dontExamples} onChange={(dontExamples) => set({ dontExamples })} addLabel="Tambah contoh" />
      </Section>
    </>
  );
}

function VisualTab({ brand }: { brand: StoredBrand }) {
  const vis = brand.kit.visual;
  const setters = useKitSetters(brand.id);
  return (
    <>
      <Section brandId={brand.id} refine="color" title="Warna" hint="Ganti warna dan lihat badge keterbacaan berubah langsung.">
        <PaletteEditor kit={brand.kit} onChange={setters.visual} />
      </Section>
      <Section brandId={brand.id} title="Font" hint="Hanya font pilihan yang sudah dikurasi supaya serasi.">
        <FontPicker
          mood={brand.kit.mood}
          heading={vis.headingFont}
          body={vis.bodyFont}
          sample={brand.name.slice(0, 10) || "Aa"}
          onChange={setters.visual}
        />
      </Section>
      <Section brandId={brand.id} title="Suasana" hint="Dipakai saat menghitung ulang palet dan memberi rekomendasi font.">
        <div className="flex flex-wrap gap-2">
          {MOOD.map((m) => (
            <Chip key={m} selected={brand.kit.mood === m} onClick={() => setters.mood(m)}>
              {m}
            </Chip>
          ))}
        </div>
      </Section>
      <Section brandId={brand.id} refine="imagery" title="Gaya foto & elemen grafis">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">Gaya foto</span>
          <div className="flex flex-wrap gap-2">
            {PHOTO_STYLE.map((s) => (
              <Chip key={s} selected={vis.photoStyle === s} onClick={() => setters.visual({ photoStyle: s })}>
                {s}
              </Chip>
            ))}
          </div>
        </div>
        <ChipEditor label="Elemen grafis" items={vis.graphicElements} onChange={(graphicElements) => setters.visual({ graphicElements })} />
      </Section>
    </>
  );
}

function RulesTab({ brand }: { brand: StoredBrand }) {
  const r = brand.kit.rules;
  const set = useKitSetters(brand.id).rules;
  return (
    <Section brandId={brand.id} refine="rules" title="Aturan visual" hint="Pegangan singkat supaya semua konten terlihat satu keluarga.">
      <ListEditor label="✅ Lakukan" items={r.visualDo} onChange={(visualDo) => set({ visualDo })} addLabel="Tambah aturan" />
      <ListEditor label="❌ Jangan" items={r.visualDont} onChange={(visualDont) => set({ visualDont })} addLabel="Tambah aturan" />
    </Section>
  );
}

// ---------------------------------------------------------------------------
// Halaman
// ---------------------------------------------------------------------------
export function BrandEditor({ brand }: { brand: StoredBrand }) {
  const credits = useRupaStore((s) => s.credits);
  const setActiveBrand = useRupaStore((s) => s.setActiveBrand);
  const [tab, setTab] = useState<TabId>("strategy");

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const next = (i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length;
    setTab(TABS[next].id);
    document.getElementById(`tab-${TABS[next].id}`)?.focus();
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-6 sm:py-8">
      <header className="flex flex-col gap-3">
        <Link href="/concepts" className="inline-flex items-center gap-1 self-start text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden /> Pilihan konsep
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold tracking-tight sm:text-3xl">{brand.name}</h1>
            <p className="text-sm text-muted-foreground">
              Brand Kit · konsep “{brand.concept.conceptName}” · {brand.kit.mood}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-10 items-center gap-1.5 rounded-full border bg-card px-3 text-sm font-medium" data-testid="credits">
              <Coins className="size-4 text-amber-600" aria-hidden /> {credits} kredit
            </span>
            <Link
              href="/studio/ideas"
              onClick={() => setActiveBrand(brand.id)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border bg-card px-4 text-sm font-medium hover:bg-muted"
              data-testid="studio-link"
            >
              <Lightbulb className="size-4" aria-hidden /> Studio Konten
            </Link>
            <Link
              href="/studio/poster"
              onClick={() => setActiveBrand(brand.id)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border bg-card px-4 text-sm font-medium hover:bg-muted"
              data-testid="poster-link"
            >
              <ImageIcon className="size-4" aria-hidden /> Poster Studio
            </Link>
            <Link
              href="/studio/video"
              onClick={() => setActiveBrand(brand.id)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border bg-card px-4 text-sm font-medium hover:bg-muted"
              data-testid="video-link"
            >
              <Film className="size-4" aria-hidden /> Naskah Video
            </Link>
            <Link href={`/brand/${brand.id}/guideline`} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-medium text-background hover:bg-foreground/85" data-testid="guideline-link">
              <FileText className="size-4" aria-hidden /> Guideline & Ekspor
            </Link>
            <a href="#versi" className="inline-flex h-10 items-center rounded-full border bg-card px-3 text-sm font-medium hover:bg-muted lg:hidden">
              Versi
            </a>
          </div>
        </div>
      </header>

      <SourceBanner source={brand.source} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          <div role="tablist" aria-label="Bagian Brand Kit" className="sticky top-0 z-20 -mx-4 flex gap-1 overflow-x-auto border-b bg-background/95 px-4 py-2 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:px-2">
            {TABS.map((t, i) => (
              <button
                key={t.id}
                id={`tab-${t.id}`}
                role="tab"
                type="button"
                aria-selected={tab === t.id}
                aria-controls={`panel-${t.id}`}
                tabIndex={tab === t.id ? 0 : -1}
                onClick={() => setTab(t.id)}
                onKeyDown={(e) => onTabKey(e, i)}
                className={`min-h-11 flex-1 rounded-xl px-4 text-sm font-semibold whitespace-nowrap transition-colors ${
                  tab === t.id ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="flex flex-col gap-4">
            {tab === "strategy" && <StrategyTab brand={brand} />}
            {tab === "verbal" && <VerbalTab brand={brand} />}
            {tab === "visual" && <VisualTab brand={brand} />}
            {tab === "rules" && <RulesTab brand={brand} />}
          </div>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-4">
          <h2 className="text-sm font-semibold text-muted-foreground">Pratinjau langsung</h2>
          <div className="mx-auto w-full max-w-sm lg:max-w-none">
            <BrandPreview brand={brand} />
          </div>
          <VersionPanel brand={brand} />
        </aside>
      </div>
    </div>
  );
}
