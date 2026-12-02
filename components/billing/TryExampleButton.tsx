"use client";

// "Coba contoh Kopi Senja" (landing, S10): membuat brand contoh langsung di browser dari fixture (tanpa AI, tanpa kredit),
// lalu membuka editornya. Klik berulang TIDAK membuat brand ganda: brand contoh yang sudah ada dibuka lagi.
import { Wand } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { exampleBrandKit, exampleConcepts, toLightConcept } from "@/lib/brand-client";
import { WizardAnswers } from "@/lib/schemas";
import { useRupaStore } from "@/lib/store";
import { exampleDraft } from "@/lib/wizard";

export function TryExampleButton({ className }: { className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  function go() {
    if (busy) return;
    setBusy(true);
    const { brands, addBrand, setActiveBrand, setConcepts, demoUser, demoLogin } = useRupaStore.getState();
    const answers = WizardAnswers.parse(exampleDraft());
    const existing = Object.values(brands).find((b) => b.name === answers.businessName && b.source === "mock");
    if (existing) {
      if (!demoUser) demoLogin(existing.name);
      setActiveBrand(existing.id);
      router.push(`/brand/${existing.id}`);
      return;
    }
    const ex = exampleConcepts(answers);
    setConcepts({ answers, ...ex, createdAt: new Date().toISOString() });
    const concept = toLightConcept(ex.data.concepts[0]);
    const kit = exampleBrandKit(concept, answers.baseColorHex);
    const id = addBrand({ answers, concept, kit: kit.data, source: kit.source });
    router.push(`/brand/${id}`);
  }

  return (
    <button type="button" onClick={go} disabled={busy} className={className} data-testid="try-example">
      <Wand className="size-5" aria-hidden /> {busy ? "Membuka contoh…" : "Coba contoh Kopi Senja"}
    </button>
  );
}
