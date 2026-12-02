// Naskah Video: storyboard 15–30 detik dari Brand Kit (S9). Membaca store (localStorage) → hanya dirender di browser.
import { DemoAuthGate } from "@/components/auth/DemoAuthGate";
import { BrowserOnly, PageSkeleton } from "@/components/BrowserOnly";
import { VideoStudio } from "@/components/studio/VideoStudio";

export default function VideoRoute() {
  return (
    <main className="flex flex-1 flex-col">
      <BrowserOnly fallback={<PageSkeleton />}>
        <DemoAuthGate>
          <VideoStudio />
        </DemoAuthGate>
      </BrowserOnly>
    </main>
  );
}
