"use client";

// Kontrol isian editor Brand Kit: teks, daftar baris, dan chip. Semua perubahan langsung ke store (onChange).
// Target sentuh ≥ 44 px, label bahasa awam.
import { Plus, X } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { inputClass } from "@/components/wizard/controls";

export function FieldShell({ label, hint, htmlFor, children }: { label: string; hint?: ReactNode; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-semibold">
        {label}
      </label>
      {hint && <p className="-mt-1 text-xs text-muted-foreground">{hint}</p>}
      {children}
    </div>
  );
}

export function TextField({
  label,
  hint,
  value,
  onChange,
  multiline,
  placeholder,
  maxLength = 400,
}: {
  label: string;
  hint?: ReactNode;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
  placeholder?: string;
  maxLength?: number;
}) {
  const id = useId();
  return (
    <FieldShell label={label} hint={hint} htmlFor={id}>
      {multiline ? (
        <textarea
          id={id}
          value={value}
          maxLength={maxLength}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          rows={3}
          className={`${inputClass} min-h-24 resize-y py-3 leading-relaxed`}
        />
      ) : (
        <input
          id={id}
          value={value}
          maxLength={maxLength}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputClass} h-11`}
        />
      )}
    </FieldShell>
  );
}

/** Daftar kalimat yang bisa diedit per baris. `fixed` = jumlah item tetap (tanpa tambah/hapus). */
export function ListEditor({
  label,
  hint,
  items,
  onChange,
  min = 0,
  max = 8,
  fixed,
  placeholder,
  addLabel = "Tambah",
  renderPrefix,
}: {
  label: string;
  hint?: ReactNode;
  items: string[];
  onChange: (items: string[]) => void;
  min?: number;
  max?: number;
  fixed?: boolean;
  placeholder?: string;
  addLabel?: string;
  renderPrefix?: (index: number) => ReactNode;
}) {
  const id = useId();
  const set = (i: number, v: string) => onChange(items.map((x, j) => (j === i ? v : x)));
  return (
    <FieldShell label={label} hint={hint} htmlFor={`${id}-0`}>
      <ul className="flex flex-col gap-2">
        {items.map((item, i) => (
          <li key={i} className="flex items-center gap-2">
            {renderPrefix?.(i)}
            <input
              id={`${id}-${i}`}
              aria-label={`${label} ${i + 1}`}
              value={item}
              maxLength={300}
              placeholder={placeholder}
              onChange={(e) => set(i, e.target.value)}
              className={`${inputClass} h-11 min-w-0 flex-1`}
            />
            {!fixed && (
              <button
                type="button"
                onClick={() => onChange(items.filter((_, j) => j !== i))}
                disabled={items.length <= min}
                aria-label={`Hapus ${label} ${i + 1}`}
                className="flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
              >
                <X className="size-4" aria-hidden />
              </button>
            )}
          </li>
        ))}
      </ul>
      {!fixed && items.length < max && (
        <button
          type="button"
          onClick={() => onChange([...items, ""])}
          className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-xl px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Plus className="size-4" aria-hidden /> {addLabel}
        </button>
      )}
    </FieldShell>
  );
}

/** Kumpulan kata/hashtag sebagai chip: ketik lalu Enter (atau koma) untuk menambah. */
export function ChipEditor({
  label,
  hint,
  items,
  onChange,
  min = 0,
  max = 12,
  normalize = (s) => s.trim(),
  placeholder = "Ketik lalu tekan Enter",
  lockedFirst,
  tone = "neutral",
}: {
  label: string;
  hint?: ReactNode;
  items: string[];
  onChange: (items: string[]) => void;
  min?: number;
  max?: number;
  normalize?: (s: string) => string;
  placeholder?: string;
  /** Item pertama tidak bisa dihapus (mis. hashtag brand). */
  lockedFirst?: string;
  tone?: "neutral" | "good" | "bad";
}) {
  const id = useId();
  const [draft, setDraft] = useState("");
  const add = () => {
    const v = normalize(draft);
    if (!v) return;
    if (items.some((x) => x.toLowerCase() === v.toLowerCase())) return setDraft("");
    if (items.length >= max) return;
    onChange([...items, v]);
    setDraft("");
  };
  const chipTone =
    tone === "good"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
      : tone === "bad"
        ? "border-rose-200 bg-rose-50 text-rose-900"
        : "border-border bg-muted/60";
  return (
    <FieldShell label={label} hint={hint} htmlFor={id}>
      <div className="flex flex-wrap gap-2">
        {items.map((item, i) => {
          const locked = i === 0 && lockedFirst !== undefined;
          return (
            <span key={`${item}-${i}`} className={`inline-flex min-h-9 items-center gap-1 rounded-full border pr-1 pl-3 text-sm ${chipTone}`}>
              {item}
              {locked ? (
                <span className="px-2 text-xs opacity-70">{lockedFirst}</span>
              ) : (
                <button
                  type="button"
                  onClick={() => onChange(items.filter((_, j) => j !== i))}
                  disabled={items.length <= min}
                  aria-label={`Hapus ${item}`}
                  className="flex size-7 items-center justify-center rounded-full hover:bg-black/10 disabled:opacity-30"
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              )}
            </span>
          );
        })}
      </div>
      {items.length < max && (
        <div className="flex gap-2">
          <input
            id={id}
            value={draft}
            placeholder={placeholder}
            maxLength={60}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                add();
              }
            }}
            className={`${inputClass} h-11 min-w-0 flex-1`}
          />
          <button
            type="button"
            onClick={add}
            className="inline-flex h-11 shrink-0 items-center gap-1 rounded-xl border px-3 text-sm font-medium hover:bg-muted"
          >
            <Plus className="size-4" aria-hidden /> Tambah
          </button>
        </div>
      )}
    </FieldShell>
  );
}
