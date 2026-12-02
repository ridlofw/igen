// Wadah Brand Kit (/brands): daftar seluruh Brand Kit tersimpan + akses ke Editor & Studio Konten.
import type { Metadata } from "next";
import { DemoAuthGate } from "@/components/auth/DemoAuthGate";
import { BrowserOnly, PageSkeleton } from "@/components/BrowserOnly";
import { BrandsHub } from "@/components/brand/BrandsHub";

export const metadata: Metadata = {
  title: "Brand Kit Saya · IGEN",
  description: "Kelola semua Brand Kit tersimpan dan mulai buat konten yang konsisten.",
};

export default function BrandsPage() {
  return (
    <main className="flex flex-1 flex-col">
      <BrowserOnly fallback={<PageSkeleton />}>
        <DemoAuthGate>
          <BrandsHub />
        </DemoAuthGate>
      </BrowserOnly>
    </main>
  );
}
