import type { Metadata } from "next";
import { BrowserOnly, PageSkeleton } from "@/components/BrowserOnly";
import { ConceptsView } from "@/components/brand/ConceptsView";

export const metadata: Metadata = { title: "Pilih Konsep · IGEN" };

export default function ConceptsPage() {
  return (
    <main className="flex flex-1 flex-col bg-muted/30">
      <BrowserOnly fallback={<PageSkeleton />}>
        <ConceptsView />
      </BrowserOnly>
    </main>
  );
}
