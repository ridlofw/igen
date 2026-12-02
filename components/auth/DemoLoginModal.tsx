"use client";

// Modal login simulasi (A2, Mode Demo): tanpa password/server, menyimpan sesi demo di browser.
import { FlaskConical, LogIn } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Modal } from "@/components/brand/Modal";
import { inputClass } from "@/components/wizard/controls";
import { useRupaStore } from "@/lib/store";
import { useUiStore } from "@/lib/ui-store";

export function DemoLoginModal() {
  const open = useUiStore((s) => s.loginOpen);
  const close = useUiStore((s) => s.closeLogin);
  return (
    <Modal open={open} onClose={close} title="Masuk ke IGEN">
      {open && <Body onClose={close} />}
    </Modal>
  );
}

function Body({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const demoLogin = useRupaStore((s) => s.demoLogin);
  const brandCount = useRupaStore((s) => Object.keys(s.brands).length);
  const [name, setName] = useState("");

  function submit(customName?: string) {
    demoLogin(customName);
    onClose();
    if (pathname === "/") router.push("/brands");
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(name);
      }}
      className="flex flex-col gap-4"
      data-testid="demo-login-dialog"
    >
      <p className="inline-flex items-center gap-2 self-start rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900" data-testid="demo-login-badge">
        <FlaskConical className="size-4" aria-hidden /> Mode Demo
      </p>
      <p className="text-sm text-muted-foreground">
        Ini adalah login simulasi lokal di browser (tanpa akun server atau password). Setelah masuk, menu{" "}
        <strong>Brand Kit</strong> dan <strong>Studio Konten</strong> akan muncul di navigasi.
      </p>
      {brandCount > 0 && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-950">
          Ada <strong>{brandCount} Brand Kit</strong> tersimpan di browser ini yang siap langsung dibuka.
        </p>
      )}
      <label htmlFor="demo-login-name" className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">Nama pemilik atau usaha (opsional)</span>
        <input
          id="demo-login-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Contoh: Sari · Kopi Senja"
          maxLength={60}
          autoFocus
          className={`${inputClass} h-11`}
        />
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="submit"
          className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-foreground px-4 text-base font-medium text-background hover:bg-foreground/85"
          data-testid="demo-login-submit"
        >
          <LogIn className="size-4" aria-hidden /> Masuk (Mode Demo)
        </button>
        <button
          type="button"
          onClick={() => submit("Pemilik UMKM Demo")}
          className="inline-flex h-12 items-center justify-center rounded-xl border px-4 text-sm font-medium hover:bg-muted"
          data-testid="demo-login-guest"
        >
          Masuk cepat
        </button>
      </div>
    </form>
  );
}
