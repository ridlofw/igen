"use client";

// Editor palet: color picker + hex per peran, cek kontras WCAG live, perbaiki otomatis, buat ulang dari warna utama.
// Edit manual TIDAK menjalankan buildPalette (pilihan user tidak ditimpa). Warna utama = baseColorHex.
import { RefreshCw, Wand2 } from "lucide-react";
import { useState } from "react";
import { inputClass } from "@/components/wizard/controls";
import { buildPalette, contrastRatio, ensureContrast } from "@/lib/color";
import { PALETTE_ROLES, type BrandKit, type Palette, type PaletteRole } from "@/lib/schemas";
import { ContrastBadge } from "./ContrastBadge";

export const ROLE_LABEL: Record<PaletteRole, { label: string; note: string }> = {
  primary: { label: "Warna utama", note: "Logo, judul, tombol" },
  secondary: { label: "Pendamping", note: "Bidang & hiasan besar" },
  accent: { label: "Aksen", note: "Sorotan kecil, stiker, label" },
  neutralDark: { label: "Gelap", note: "Teks isi" },
  neutralLight: { label: "Terang", note: "Latar" },
};

const HEX = /^#[0-9a-fA-F]{6}$/;

function ColorRow({ role, value, onChange }: { role: PaletteRole; value: string; onChange: (hex: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? value;
  const valid = HEX.test(shown);
  return (
    <li className="flex items-center gap-3">
      <label className="relative size-12 shrink-0 cursor-pointer overflow-hidden rounded-xl border border-black/10 shadow-sm" style={{ background: value }}>
        <span className="sr-only">Pilih {ROLE_LABEL[role].label}</span>
        <input
          type="color"
          value={value}
          onChange={(e) => {
            setDraft(null);
            onChange(e.target.value.toLowerCase());
          }}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
          data-role={role}
        />
      </label>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold">{ROLE_LABEL[role].label}</div>
        <div className="truncate text-xs text-muted-foreground">{ROLE_LABEL[role].note}</div>
      </div>
      <div className="w-28 shrink-0">
        <input
          aria-label={`Kode warna ${ROLE_LABEL[role].label}`}
          value={shown}
          maxLength={7}
          spellCheck={false}
          onChange={(e) => {
            let v = e.target.value.trim();
            if (v && !v.startsWith("#")) v = `#${v}`;
            setDraft(v);
            if (HEX.test(v)) onChange(v.toLowerCase());
          }}
          onBlur={() => setDraft(null)}
          aria-invalid={!valid}
          className={`${inputClass} h-11 px-3 font-mono text-sm uppercase`}
        />
      </div>
    </li>
  );
}

type Check = { label: string; fg: PaletteRole; bg: PaletteRole; fix: PaletteRole };
const CHECKS: Check[] = [
  { label: "Teks isi (gelap di atas terang)", fg: "neutralDark", bg: "neutralLight", fix: "neutralDark" },
  // Kontras simetris: angka ini juga berlaku untuk teks terang di atas tombol warna utama.
  { label: "Judul & tombol (utama ↔ terang)", fg: "primary", bg: "neutralLight", fix: "primary" },
  { label: "Label gelap di atas aksen", fg: "neutralDark", bg: "accent", fix: "accent" },
];

export function PaletteEditor({ kit, onChange }: { kit: BrandKit; onChange: (visual: Partial<BrandKit["visual"]>) => void }) {
  const p = kit.visual.palette;
  const setRole = (role: PaletteRole, hex: string) => {
    const palette: Palette = { ...p, [role]: hex };
    onChange(role === "primary" ? { palette, baseColorHex: hex } : { palette });
  };
  const fix = (c: Check) => {
    const other = c.fix === c.fg ? p[c.bg] : p[c.fg];
    setRole(c.fix, ensureContrast(p[c.fix], other, 4.5));
  };
  return (
    <div className="flex flex-col gap-5">
      <ul className="flex flex-col gap-3" aria-label="Warna palet">
        {PALETTE_ROLES.map((role) => (
          <ColorRow key={role} role={role} value={p[role]} onChange={(hex) => setRole(role, hex)} />
        ))}
      </ul>

      <button
        type="button"
        onClick={() => {
          const palette = buildPalette(p.primary, kit.mood);
          onChange({ palette, baseColorHex: palette.primary });
        }}
        className="inline-flex min-h-11 items-center gap-2 self-start rounded-xl border px-3 text-sm font-medium hover:bg-muted"
      >
        <RefreshCw className="size-4" aria-hidden /> Hitung ulang 4 warna lain dari warna utama
      </button>

      <div className="flex flex-col gap-2">
        <h4 className="text-sm font-semibold">Cek keterbacaan</h4>
        <ul className="flex flex-col gap-2" data-testid="contrast-checks">
          {CHECKS.map((c) => {
            const ok = contrastRatio(p[c.fg], p[c.bg]) >= 4.5;
            return (
              <li key={c.label} className="flex items-center gap-3 rounded-xl border p-2.5">
                <span
                  className="flex h-12 w-14 shrink-0 items-center justify-center rounded-lg border border-black/10 text-lg font-bold"
                  style={{ background: p[c.bg], color: p[c.fg] }}
                  aria-hidden
                >
                  Aa
                </span>
                <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
                  <span className="text-sm">{c.label}</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <ContrastBadge fg={p[c.fg]} bg={p[c.bg]} />
                    {!ok && (
                      <button
                        type="button"
                        onClick={() => fix(c)}
                        className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium text-amber-900 underline-offset-2 hover:bg-amber-50 hover:underline"
                      >
                        <Wand2 className="size-3.5" aria-hidden /> Perbaiki otomatis ({ROLE_LABEL[c.fix].label.toLowerCase()})
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
