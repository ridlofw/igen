// Poster Studio: 3 poster berdampingan dari Brand Kit (S8). Membaca store (localStorage) → hanya dirender di browser.
import { DemoAuthGate } from "@/components/auth/DemoAuthGate";
import { BrowserOnly, PageSkeleton } from "@/components/BrowserOnly";
import { PosterStudio } from "@/components/studio/PosterStudio";

export default function PosterRoute() {
  return (
    <main className="flex flex-1 flex-col">
      <BrowserOnly fallback={<PageSkeleton />}>
        <DemoAuthGate>
          <PosterStudio />
        </DemoAuthGate>
      </BrowserOnly>
    </main>
  );
}
