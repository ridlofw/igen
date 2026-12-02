// Dokumen Brand Guideline (S5). Dipakai di /brand/[id]/guideline (layar) dan /brand/[id]/print (cetak A4).
// Hanya menampilkan isi store; tidak memanggil AI. Warna swatch memakai nilai MENTAH + badge WCAG.
import { ensureContrast, readableTextOn } from "@/lib/color";
import { fontVar, getFont } from "@/lib/fonts";
import { LANGUAGE_LABEL, PLATFORM_LABEL } from "@/lib/wizard";
import { PALETTE_ROLES } from "@/lib/schemas";
import type { StoredBrand } from "@/lib/store";
import { ContrastBadge } from "./ContrastBadge";
import { ROLE_LABEL } from "./PaletteEditor";

function boldWeight(fontId: string) {
  const w = getFont(fontId).weights.filter((x) => x <= 700);
  return w.length ? Math.max(...w) : 400;
}

const CHECKS = [
  { label: "Judul & tombol di atas latar terang", fg: "primary", bg: "neutralLight" },
  { label: "Teks isi di atas latar terang", fg: "neutralDark", bg: "neutralLight" },
  { label: "Teks terang di atas warna utama", fg: "neutralLight", bg: "primary" },
] as const;

function Heading({ children, n }: { children: React.ReactNode; n: string }) {
  return (
    <h2 className="print-heading mb-4 flex items-baseline gap-3 text-xl font-bold tracking-tight">
      <span className="text-sm font-semibold text-muted-foreground">{n}</span>
      {children}
    </h2>
  );
}

function List({ items, tone }: { items: string[]; tone?: "do" | "dont" }) {
  return (
    <ul className="flex flex-col gap-1.5 text-sm leading-relaxed">
      {items.map((x, i) => (
        <li key={i} className="flex gap-2">
          <span aria-hidden>{tone === "do" ? "✅" : tone === "dont" ? "❌" : "•"}</span>
          <span>{x}</span>
        </li>
      ))}
    </ul>
  );
}

export function GuidelineDocument({ brand, print = false }: { brand: StoredBrand; print?: boolean }) {
  const { kit, answers } = brand;
  const p = kit.visual.palette;
  const heading = fontVar(kit.visual.headingFont);
  const body = fontVar(kit.visual.bodyFont);
  const isCaps = kit.visual.headingFont === "Bebas Neue";
  const headingColor = ensureContrast(p.primary, p.neutralLight, 4.5);
  const pageBreak = print ? "print-page-break" : "";
  const card = "print-avoid rounded-2xl border bg-card p-4 sm:p-5";

  return (
    <article className="flex flex-col gap-10 print:gap-6" data-testid="guideline-doc">
      {/* Sampul */}
      <header
        className="print-avoid flex flex-col justify-end gap-4 overflow-hidden rounded-3xl p-6 sm:p-10"
        style={{ background: p.neutralLight, color: p.neutralDark, minHeight: print ? 0 : 280, borderTop: `14px solid ${p.primary}` }}
      >
        <span className="text-sm font-semibold tracking-[0.2em] uppercase opacity-70">Brand Guideline · {kit.mood}</span>
        <h1
          style={{
            fontFamily: heading,
            fontWeight: boldWeight(kit.visual.headingFont),
            color: headingColor,
            fontSize: isCaps ? 72 : 56,
            lineHeight: 1,
            textTransform: isCaps ? "uppercase" : undefined,
            overflowWrap: "anywhere",
          }}
        >
          {brand.name}
        </h1>
        <p style={{ fontFamily: body, fontSize: 22, lineHeight: 1.3 }}>{kit.verbal.taglines[0]}</p>
      </header>

      {/* 1 Strategi */}
      <section>
        <Heading n="01">Strategi brand</Heading>
        <div className="flex flex-col gap-4">
          <div className={card}>
            <h3 className="text-sm font-semibold text-muted-foreground">Posisi brand</h3>
            <p className="mt-1 text-base leading-relaxed print:text-sm">{kit.strategy.positioning}</p>
            <h3 className="mt-4 text-sm font-semibold text-muted-foreground">Nilai yang ditawarkan</h3>
            <p className="mt-1 text-base leading-relaxed print:text-sm">{kit.strategy.valueProposition}</p>
            <h3 className="mt-4 text-sm font-semibold text-muted-foreground">Kepribadian brand</h3>
            <p className="mt-1 text-base leading-relaxed print:text-sm">
              <strong>{kit.strategy.archetype}.</strong> {kit.strategy.archetypeReason}
            </p>
            <h3 className="mt-4 text-sm font-semibold text-muted-foreground">Platform utama</h3>
            <p className="mt-1 text-base leading-relaxed print:text-sm">{answers.platforms.map((x) => PLATFORM_LABEL[x]).join(", ")}</p>
          </div>
          <div className={`grid gap-4 ${kit.strategy.personas.length > 1 ? "md:grid-cols-2 print:grid-cols-2" : ""}`}>
            {kit.strategy.personas.map((per, i) => (
              <div key={i} className={card}>
                <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Persona {i + 1}</span>
                <h3 className="text-lg font-bold">{per.name}</h3>
                <p className="text-sm text-muted-foreground">
                  {per.age} · {per.occupation}
                </p>
                <p className="mt-2 text-sm leading-relaxed">{per.description}</p>
                <h4 className="mt-3 text-sm font-semibold">Kebutuhan</h4>
                <List items={per.needs} />
                <p className="mt-3 text-sm">
                  <span className="font-semibold">Sering melihat konten di:</span> {per.channels.join(", ") || "-"}
                </p>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* 2 Verbal */}
      <section className={pageBreak}>
        <Heading n="02">Gaya bahasa</Heading>
        <div className="flex flex-col gap-4">
          <div className={card}>
            <div className="flex flex-wrap gap-2">
              {kit.verbal.toneAdjectives.map((t) => (
                <span key={t} className="rounded-full px-4 py-1.5 text-sm font-semibold" style={{ background: p.primary, color: readableTextOn(p.primary, "#000000", "#ffffff") }}>
                  {t}
                </span>
              ))}
            </div>
            <p className="mt-3 text-sm leading-relaxed">{kit.verbal.toneExplanation}</p>
            <p className="mt-3 text-sm">
              <span className="font-semibold">Gaya:</span> {LANGUAGE_LABEL[answers.language].label} · contoh {LANGUAGE_LABEL[answers.language].example}
            </p>
          </div>
          <div className={card}>
            <h3 className="mb-2 text-sm font-semibold text-muted-foreground">Tagline</h3>
            <ol className="flex flex-col gap-1.5 text-base">
              {kit.verbal.taglines.map((t, i) => (
                <li key={i}>
                  <span className="text-muted-foreground">{i + 1}.</span> {t}
                </li>
              ))}
            </ol>
            <h3 className="mt-4 mb-2 text-sm font-semibold text-muted-foreground">Hashtag</h3>
            <p className="text-sm font-medium">{kit.verbal.hashtags.join("  ")}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 print:grid-cols-2">
            <div className={card}>
              <h3 className="mb-2 text-sm font-semibold">Kata yang dianjurkan</h3>
              <List items={kit.verbal.wordsToUse} tone="do" />
            </div>
            <div className={card}>
              <h3 className="mb-2 text-sm font-semibold">Kata yang dihindari</h3>
              <List items={kit.verbal.wordsToAvoid} tone="dont" />
            </div>
            <div className={card}>
              <h3 className="mb-2 text-sm font-semibold">Contoh kalimat yang sesuai</h3>
              <List items={kit.verbal.doExamples} tone="do" />
            </div>
            <div className={card}>
              <h3 className="mb-2 text-sm font-semibold">Contoh kalimat yang tidak sesuai</h3>
              <List items={kit.verbal.dontExamples} tone="dont" />
            </div>
          </div>
        </div>
      </section>

      {/* 3 Visual */}
      <section className={pageBreak}>
        <Heading n="03">Identitas visual</Heading>
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 print:grid-cols-5">
            {PALETTE_ROLES.map((r) => (
              <div key={r} className="print-avoid overflow-hidden rounded-2xl border" data-swatch={r}>
                <div className="flex h-24 items-end p-3 text-lg font-bold" style={{ background: p[r], color: readableTextOn(p[r]) }} aria-hidden>
                  Aa
                </div>
                <div className="p-3">
                  <div className="text-sm font-semibold">{ROLE_LABEL[r].label}</div>
                  <div className="font-mono text-sm">{p[r].toUpperCase()}</div>
                  <div className="text-xs text-muted-foreground">{ROLE_LABEL[r].note}</div>
                </div>
              </div>
            ))}
          </div>
          <div className={card}>
            <h3 className="mb-3 text-sm font-semibold">Keterbacaan warna (WCAG)</h3>
            <ul className="flex flex-col gap-2">
              {CHECKS.map((c) => (
                <li key={c.label} className="flex flex-wrap items-center gap-3">
                  <span className="flex h-10 w-12 items-center justify-center rounded-lg border border-black/10 text-base font-bold" style={{ background: p[c.bg], color: p[c.fg] }} aria-hidden>
                    Aa
                  </span>
                  <span className="min-w-0 flex-1 text-sm">{c.label}</span>
                  <ContrastBadge fg={p[c.fg]} bg={p[c.bg]} />
                </li>
              ))}
            </ul>
          </div>
          <div className="grid gap-4 md:grid-cols-2 print:grid-cols-2">
            <div className={card}>
              <h3 className="text-sm font-semibold text-muted-foreground">Font judul</h3>
              <div style={{ fontFamily: heading, fontWeight: boldWeight(kit.visual.headingFont), fontSize: 36, lineHeight: 1.1, textTransform: isCaps ? "uppercase" : undefined }}>
                {kit.visual.headingFont}
              </div>
              <p style={{ fontFamily: heading, fontWeight: boldWeight(kit.visual.headingFont) }} className="mt-2 text-sm">
                ABCDEFGHIJKLM abcdefghijklm 0123456789
              </p>
            </div>
            <div className={card}>
              <h3 className="text-sm font-semibold text-muted-foreground">Font isi</h3>
              <div style={{ fontFamily: body, fontSize: 36, lineHeight: 1.1 }}>{kit.visual.bodyFont}</div>
              <p style={{ fontFamily: body }} className="mt-2 text-sm">
                ABCDEFGHIJKLM abcdefghijklm 0123456789
              </p>
            </div>
          </div>
          <div className={card}>
            <h3 className="text-sm font-semibold text-muted-foreground">Gaya foto</h3>
            <p className="mt-1 text-base">{kit.visual.photoStyle}</p>
            <h3 className="mt-4 text-sm font-semibold text-muted-foreground">Elemen grafis</h3>
            <p className="mt-1 text-base">{kit.visual.graphicElements.join(", ") || "-"}</p>
          </div>
        </div>
      </section>

      {/* 4 Aturan */}
      <section>
        <Heading n="04">Aturan visual</Heading>
        <div className="grid gap-4 md:grid-cols-2 print:grid-cols-2">
          <div className={card}>
            <h3 className="mb-2 text-sm font-semibold">Lakukan</h3>
            <List items={kit.rules.visualDo} tone="do" />
          </div>
          <div className={card}>
            <h3 className="mb-2 text-sm font-semibold">Jangan</h3>
            <List items={kit.rules.visualDont} tone="dont" />
          </div>
        </div>
      </section>

      <footer className="text-xs text-muted-foreground">
        Dibuat dengan IGEN · {new Date(brand.updatedAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
      </footer>
    </article>
  );
}
