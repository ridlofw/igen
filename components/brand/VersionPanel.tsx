"use client";

// Riwayat versi Brand Kit: simpan versi (dengan nama opsional), daftar versi, kembalikan (konfirmasi 2 langkah).
import { History, RotateCcw, Save } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/wizard/controls";
import { sameKit, useRupaStore, type StoredBrand } from "@/lib/store";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function VersionPanel({ brand }: { brand: StoredBrand }) {
  const saveVersion = useRupaStore((s) => s.saveVersion);
  const restoreVersion = useRupaStore((s) => s.restoreVersion);
  const [label, setLabel] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const versions = [...brand.versions].reverse();
  const unsaved = !brand.versions.some((v) => sameKit(v.kit, brand.kit));

  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4" aria-labelledby="versi-title" id="versi">
      <h2 id="versi-title" className="flex items-center gap-2 text-base font-semibold">
        <History className="size-4" aria-hidden /> Riwayat versi
      </h2>
      <p className="text-xs text-muted-foreground">
        Setiap perubahan otomatis tersimpan di browser ini. “Simpan versi” membuat titik simpan yang bisa kamu kembalikan nanti.
      </p>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const saved = saveVersion(brand.id, label);
          if (saved) setNote(`Tersimpan sebagai “${saved}”.`);
          setLabel("");
        }}
      >
        <input
          aria-label="Nama versi (opsional)"
          placeholder={`Versi ${brand.versions.length + 1}`}
          value={label}
          maxLength={40}
          onChange={(e) => setLabel(e.target.value)}
          className={`${inputClass} h-11 min-w-0 flex-1 text-sm`}
        />
        <Button type="submit" className="h-11 gap-1.5 px-3">
          <Save className="size-4" aria-hidden /> Simpan versi
        </Button>
      </form>
      {note && (
        <p role="status" className="text-xs font-medium text-emerald-700">
          {note}
        </p>
      )}
      {unsaved && <p className="text-xs text-amber-800">Ada perubahan yang belum disimpan sebagai versi.</p>}
      <ul className="flex flex-col divide-y" data-testid="version-list">
        {versions.map((v) => {
          const current = sameKit(v.kit, brand.kit);
          return (
            <li key={v.id} className="flex items-center gap-2 py-2">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{v.label}</div>
                <div className="text-xs text-muted-foreground">{fmtDate(v.savedAt)}</div>
              </div>
              {current ? (
                <span className="rounded-full bg-muted px-2 py-1 text-xs text-muted-foreground">Sedang dipakai</span>
              ) : confirmId === v.id ? (
                <span className="flex gap-1">
                  <Button
                    variant="outline"
                    className="h-9 px-2 text-xs"
                    onClick={() => {
                      restoreVersion(brand.id, v.id);
                      setConfirmId(null);
                      setNote(`Brand Kit dikembalikan ke “${v.label}”.`);
                    }}
                  >
                    Ya, kembalikan
                  </Button>
                  <Button variant="ghost" className="h-9 px-2 text-xs" onClick={() => setConfirmId(null)}>
                    Batal
                  </Button>
                </span>
              ) : (
                <Button variant="ghost" className="h-9 gap-1 px-2 text-xs" onClick={() => setConfirmId(v.id)}>
                  <RotateCcw className="size-3.5" aria-hidden /> Kembalikan
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
