"use client";

// Penjaga halaman workspace (A2): jika belum login Mode Demo, tampilkan ajakan Masuk tanpa menghapus data tersimpan.
import { Layers, LogIn } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { useRupaStore } from "@/lib/store";
import { useUiStore } from "@/lib/ui-store";

export function DemoAuthGate({ children }: { children: ReactNode }) {
  const demoUser = useRupaStore((s) => s.demoUser);
  const brandCount = useRupaStore((s) => Object.keys(s.brands).length);
  const openLogin = useUiStore((s) => s.openLogin);

  if (demoUser) return <>{children}</>;

  return (
    <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center" data-testid="demo-auth-gate">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-muted">
        <Layers className="size-6 text-foreground" aria-hidden />
      </div>
      <h1 className="text-2xl font-bold tracking-tight">Masuk dulu untuk membuka workspace</h1>
      <p className="text-sm text-muted-foreground">
        Setelah masuk (Mode Demo), kamu bisa membuka semua Brand Kit yang tersimpan serta membuat ide, caption, poster, dan naskah video.
      </p>
      {brandCount > 0 && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-950">
          Ditemukan <strong>{brandCount} Brand Kit</strong> tersimpan di browser ini.
        </p>
      )}
      <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
        <button
          type="button"
          onClick={openLogin}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-foreground px-5 text-base font-medium text-background hover:bg-foreground/85"
          data-testid="gate-login-button"
        >
          <LogIn className="size-4" aria-hidden /> Masuk (Mode Demo)
        </button>
        <Link href="/wizard" className={buttonVariants({ variant: "outline", size: "lg", className: "h-12 px-5 text-base" })}>
          Buat Brand Kit baru
        </Link>
      </div>
      <Link href="/" className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
        Kembali ke beranda
      </Link>
    </div>
  );
}
