"use client";

// Pilih font judul & isi HANYA dari daftar kurasi (Bagian 6.6). Contoh huruf dirender dengan font itu.
import { OptionCard } from "@/components/wizard/controls";
import { fontVar } from "@/lib/fonts";
import { BODY_FONTS, HEADING_FONTS, MOOD_FONT_PAIRS, type BodyFont, type HeadingFont, type Mood } from "@/lib/schemas";

function FontGrid<T extends string>({
  title,
  options,
  value,
  recommended,
  sample,
  onChange,
}: {
  title: string;
  options: readonly T[];
  value: T;
  recommended: T;
  sample: string;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-semibold">{title}</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {options.map((f) => (
          <OptionCard key={f} selected={value === f} onClick={() => onChange(f)} className="!p-3">
            <span
              className="block truncate pr-6 text-2xl leading-tight"
              style={{ fontFamily: fontVar(f), textTransform: f === "Bebas Neue" ? "uppercase" : undefined }}
            >
              {sample}
            </span>
            <span className="mt-1 text-xs text-muted-foreground">
              {f}
              {f === recommended && <span className="ml-1 font-medium text-emerald-700">· cocok</span>}
            </span>
          </OptionCard>
        ))}
      </div>
    </fieldset>
  );
}

export function FontPicker({
  mood,
  heading,
  body,
  sample,
  onChange,
}: {
  mood: Mood;
  heading: HeadingFont;
  body: BodyFont;
  sample: string;
  onChange: (patch: { headingFont?: HeadingFont; bodyFont?: BodyFont }) => void;
}) {
  const pair = MOOD_FONT_PAIRS[mood];
  return (
    <div className="flex flex-col gap-5">
      <FontGrid
        title="Font judul"
        options={HEADING_FONTS}
        value={heading}
        recommended={pair.heading}
        sample={sample}
        onChange={(headingFont) => onChange({ headingFont })}
      />
      <FontGrid
        title="Font isi"
        options={BODY_FONTS}
        value={body}
        recommended={pair.body}
        sample="Aa Bb 123"
        onChange={(bodyFont) => onChange({ bodyFont })}
      />
    </div>
  );
}
