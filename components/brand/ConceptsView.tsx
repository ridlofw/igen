"use client";

// Halaman pilih konsep. Membaca hasil /api/brand/concepts dari store (tidak memanggil AI saat dibuka).
// "Pilih ini" → Rencana B: POST /api/brand/expand untuk konsep terpilih → simpan ke store → /brand/[id].
import { ArrowLeft, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { exampleBrandKit, fetchBrandKit, FriendlyError, toLightConcept } from "@/lib/brand-client";
import { useRupaStore } from "@/lib/store";
import { ConceptCard } from "./ConceptCard";
import { SourceBanner } from "./SourceBanner";

export function ConceptsView() {
  const router = useRouter();
  const result = useRupaStore((s) => s.concepts);
  const addBrand = useRupaStore((s) => s.addBrand);
  const [picking, setPicking] = useState<number | null>(null);
  const [error, setError] = useState<{ index: number; message: string } | null>(null);

  if (!result) {
    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Belum ada konsep</h1>
        <p className="text-muted-foreground">Jawab beberapa pertanyaan singkat dulu, nanti IGEN menyiapkan 3 konsep brand untukmu.</p>
        <Link href="/wizard" className={buttonVariants({ size: "lg", className: "h-12 px-5 text-base" })}>
          <Sparkles /> Mulai isi pertanyaan
        </Link>
      </div>
    );
  }

  const { answers, data, source } = result;

  async function pick(index: number, useExample = false) {
    const concept = toLightConcept(data.concepts[index]);
    setPicking(index);
    setError(null);
    try {
      const res = useExample
        ? exampleBrandKit(concept, answers.baseColorHex)
        : await fetchBrandKit(answers, concept);
      const id = addBrand({ answers, concept, kit: res.data, source: res.source });
      router.push(`/brand/${id}`);
    } catch (e) {
      setPicking(null);
      setError({
        index,
        message: e instanceof FriendlyError ? e.message : "Maaf, Brand Kit belum berhasil disusun. Coba lagi.",
      });
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:py-10">
      <header className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2 text-sm">
          <Link href="/" className="inline-flex min-h-11 items-center font-bold tracking-[0.2em]">
            IGEN
          </Link>
          <Link href="/wizard" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-muted-foreground hover:bg-muted">
            <ArrowLeft className="size-4" aria-hidden /> Ubah jawaban
          </Link>
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl leading-tight font-bold tracking-tight sm:text-4xl">
            3 arah brand untuk <span className="break-words">{answers.businessName}</span>
          </h1>
          <p className="max-w-2xl text-muted-foreground">
            Bandingkan warna, huruf, dan gaya bicaranya. Pilih satu yang paling terasa “kamu” — semuanya masih bisa diubah di
            langkah berikutnya.
          </p>
        </div>
        <SourceBanner source={source} />
      </header>

      <div className="mx-auto grid w-full max-w-xl gap-5 lg:max-w-none lg:grid-cols-3">
        {data.concepts.map((c, i) => (
          <ConceptCard
            key={`${c.conceptName}-${i}`}
            concept={c}
            index={i}
            answers={answers}
            picking={picking === i}
            disabled={picking !== null}
            onPick={() => void pick(i)}
            error={error?.index === i ? error.message : null}
            onUseExample={() => void pick(i, true)}
          />
        ))}
      </div>
    </div>
  );
}
