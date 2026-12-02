"use client";

// Editor Brand Kit (S4). Data dari store (localStorage) → dirender hanya di browser.
import { useParams } from "next/navigation";
import { DemoAuthGate } from "@/components/auth/DemoAuthGate";
import { BrandEditor } from "@/components/brand/BrandEditor";
import { BrowserOnly, PageSkeleton } from "@/components/BrowserOnly";
import { NoBrand } from "@/components/brand/NoBrand";
import { useRupaStore } from "@/lib/store";

function BrandEditorPage() {
  const { id } = useParams<{ id: string }>();
  const brand = useRupaStore((s) => s.brands[id]);

  if (!brand) return <NoBrand />;
  return <BrandEditor brand={brand} />;
}

export default function BrandPage() {
  return (
    <main className="flex flex-1 flex-col">
      <BrowserOnly fallback={<PageSkeleton />}>
        <DemoAuthGate>
          <BrandEditorPage />
        </DemoAuthGate>
      </BrowserOnly>
    </main>
  );
}
