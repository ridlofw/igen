"use client";

// Render anak HANYA di browser (React 19.3 `browser()`, lihat docs Next 16 single-page-applications).
// Dipakai untuk halaman yang membaca store localStorage, supaya tidak ada hydration mismatch.
// Saat prerender, `fallback` menjadi HTML awal.
import { Suspense, use, type ReactNode } from "react";
import { browser } from "react-dom";

function Gate({ children }: { children: ReactNode }) {
  use(browser("Data IGEN disimpan di localStorage browser."));
  return <>{children}</>;
}

export function BrowserOnly({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  return (
    <Suspense fallback={fallback}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}

export function PageSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-10" aria-busy="true">
      <div className="h-2 w-full animate-pulse rounded-full bg-muted" />
      <div className="h-8 w-2/3 animate-pulse rounded-lg bg-muted" />
      <div className="h-40 w-full animate-pulse rounded-2xl bg-muted" />
    </div>
  );
}
