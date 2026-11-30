import type { Metadata } from "next";
import { BrowserOnly, PageSkeleton } from "@/components/BrowserOnly";
import { Wizard } from "@/components/wizard/Wizard";

export const metadata: Metadata = { title: "Buat Brand Kit · RUPA" };

export default function WizardPage() {
  return (
    <main className="flex flex-1 flex-col bg-background">
      <BrowserOnly fallback={<PageSkeleton />}>
        <Wizard />
      </BrowserOnly>
    </main>
  );
}
