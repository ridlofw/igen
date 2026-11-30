"use client";

// Kontrol kecil wizard: kartu pilihan, chip, input teks. Target sentuh ≥ 44 px.
import { Check } from "lucide-react";
import type { ReactNode } from "react";

export function OptionCard({
  selected,
  onClick,
  children,
  className = "",
  disabled,
  bare,
}: {
  /** Tanpa padding (untuk kartu bergambar). */
  bare?: boolean;
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      disabled={disabled}
      className={`relative flex min-h-11 w-full flex-col items-start rounded-2xl border-2 text-left ${bare ? "" : "p-4"} transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-45 ${
        selected
          ? "border-foreground bg-foreground/[0.03] shadow-sm"
          : "border-border bg-card hover:border-foreground/30 hover:bg-muted/50"
      } ${className}`}
    >
      {selected && (
        <span className="absolute top-2.5 right-2.5 z-10 flex size-6 items-center justify-center rounded-full bg-foreground text-background">
          <Check className="size-4" aria-hidden />
        </span>
      )}
      {children}
    </button>
  );
}

export function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${
        selected ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:bg-muted"
      }`}
    >
      {selected && <Check className="size-4" aria-hidden />}
      {children}
    </button>
  );
}

export function FieldLabel({ htmlFor, children, extra }: { htmlFor?: string; children: ReactNode; extra?: ReactNode }) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-2">
      <label htmlFor={htmlFor} className="text-sm font-semibold">
        {children}
      </label>
      {extra && <span className="text-xs text-muted-foreground">{extra}</span>}
    </div>
  );
}

export const inputClass =
  "w-full rounded-xl border border-input bg-card px-4 text-base outline-none transition-shadow placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40";
