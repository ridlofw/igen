// Studio Konten: ide + caption + Brand Consistency Score (S7). Membaca store (localStorage) → hanya dirender di browser.
import { BrowserOnly, PageSkeleton } from "@/components/BrowserOnly";
import { IdeasStudio } from "@/components/studio/IdeasStudio";

export default function IdeasRoute() {
  return (
    <main className="flex flex-1 flex-col">
      <BrowserOnly fallback={<PageSkeleton />}>
        <IdeasStudio />
      </BrowserOnly>
    </main>
  );
}
