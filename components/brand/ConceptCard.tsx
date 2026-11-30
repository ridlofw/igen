"use client";

// Kartu satu konsep: mini poster, palet (Color Engine), contoh font, kata sifat tone, contoh caption, tombol pilih.
import { Check, LoaderCircle, RefreshCw, Sparkles, TriangleExclamationPoint } from "lucide-react";
import { Button } from "@/components/ui/button";
import { readableTextOn } from "@/lib/color";
import { fontVar } from "@/lib/fonts";
import { PALETTE_ROLES, type BrandConceptCard, type PaletteRole, type WizardAnswers } from "@/lib/schemas";
import { sampleCaption } from "@/lib/wizard";
import { ConceptPoster } from "./ConceptPoster";

const ROLE_LABEL: Record<PaletteRole, string> = {
  primary: "Utama",
  secondary: "Kedua",
  accent: "Aksen",
  neutralDark: "Gelap",
  neutralLight: "Terang",
};

export function ConceptCard({
  concept,
  index,
  answers,
  picking,
  disabled,
  onPick,
  error,
  onUseExample,
}: {
  /** Pesan error ramah jika Brand Kit untuk kartu ini gagal disusun. */
  error: string | null;
  onUseExample: () => void;
  concept: BrandConceptCard;
  index: number;
  answers: WizardAnswers;
  picking: boolean;
  disabled: boolean;
  onPick: () => void;
}) {
  return (
    <article className="flex flex-col gap-5 rounded-3xl border bg-card p-4 shadow-sm sm:p-5">
      <header className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <span className="flex size-6 items-center justify-center rounded-full bg-foreground text-background">{index + 1}</span>
          <span className="rounded-full bg-muted px-2.5 py-1">{concept.mood}</span>
        </div>
        <h2 className="text-xl font-bold tracking-tight">{concept.conceptName}</h2>
        <p className="text-sm text-muted-foreground">{concept.oneLiner}</p>
      </header>

      <ConceptPoster concept={concept} businessName={answers.businessName} />

      {/* Palet */}
      <section aria-label="Palet warna">
        <h3 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Palet warna</h3>
        <div className="grid grid-cols-5 gap-1.5">
          {PALETTE_ROLES.map((role) => {
            const hex = concept.palette[role];
            return (
              <div key={role} className="flex min-w-0 flex-col gap-1">
                <div
                  className="flex aspect-square w-full items-end justify-center rounded-lg border border-black/10 pb-1 text-[10px] font-semibold"
                  style={{ background: hex, color: readableTextOn(hex) }}
                  title={hex}
                >
                  Aa
                </div>
                <span className="truncate text-center text-[11px] leading-tight">{ROLE_LABEL[role]}</span>
                <span className="truncate text-center font-mono text-[10px] text-muted-foreground">{hex.toUpperCase()}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Font */}
      <section aria-label="Huruf" className="grid grid-cols-2 gap-3">
        <div className="min-w-0 rounded-xl bg-muted/60 p-3">
          <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Judul</p>
          <p
            className="text-xl leading-tight break-words"
            style={{ fontFamily: fontVar(concept.headingFont), fontWeight: concept.headingFont === "Bebas Neue" ? 400 : 700 }}
          >
            {concept.headingFont}
          </p>
        </div>
        <div className="min-w-0 rounded-xl bg-muted/60 p-3">
          <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Isi</p>
          <p className="text-lg leading-tight break-words" style={{ fontFamily: fontVar(concept.bodyFont) }}>
            {concept.bodyFont}
          </p>
        </div>
      </section>

      {/* Tone */}
      <section aria-label="Gaya bicara" className="flex flex-wrap gap-1.5">
        {concept.toneAdjectives.map((t) => (
          <span key={t} className="rounded-full border px-3 py-1 text-xs font-medium">
            {t}
          </span>
        ))}
      </section>

      {/* Contoh caption */}
      <section aria-label="Contoh caption" className="rounded-xl border border-dashed p-3">
        <p className="mb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Contoh caption</p>
        <p className="text-sm leading-relaxed" style={{ fontFamily: fontVar(concept.bodyFont) }}>
          {sampleCaption(concept, answers)}
        </p>
      </section>

      {error && (
        <div role="alert" className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-red-950">
          <p className="flex gap-2 text-sm">
            <TriangleExclamationPoint className="mt-0.5 size-4 shrink-0 text-red-600" aria-hidden />
            {error}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" className="h-11 bg-white" onClick={onPick}>
              <RefreshCw /> Coba lagi
            </Button>
            <Button className="h-11" onClick={onUseExample}>
              <Sparkles /> Pakai contoh
            </Button>
          </div>
        </div>
      )}

      <Button size="lg" className={`mt-auto h-12 w-full text-base ${error ? "hidden" : ""}`} onClick={onPick} disabled={disabled}>
        {picking ? (
          <>
            <LoaderCircle className="animate-spin" /> Menyusun Brand Kit…
          </>
        ) : (
          <>
            <Check /> Pilih ini
          </>
        )}
      </Button>
    </article>
  );
}
