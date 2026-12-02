// Halaman kode akses demo. Form HTML biasa (tanpa JS) → POST /api/unlock.
import type { Metadata } from "next";
import { Suspense } from "react";
import { safeNext } from "@/lib/guard";

export const metadata: Metadata = { title: "Kode akses — IGEN" };

async function UnlockForm({ searchParams }: { searchParams: PageProps<"/unlock">["searchParams"] }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const next = safeNext(one(sp.next));
  const errCode = one(sp.error);
  const errorMsg =
    errCode === "rate"
      ? "Terlalu banyak percobaan kode. Tunggu beberapa menit lalu coba lagi."
      : errCode === "1"
        ? "Kode akses salah. Periksa lagi, lalu coba sekali lagi."
        : null;
  return (
    <form action="/api/unlock" method="post" className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <label htmlFor="code" className="text-sm font-semibold">
        Kode akses
      </label>
      <input
        id="code"
        name="code"
        type="password"
        autoComplete="off"
        autoFocus
        required
        className="h-11 rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-invalid={errorMsg !== null}
        aria-describedby={errorMsg ? "code-error" : undefined}
      />
      {errorMsg ? (
        <p id="code-error" role="alert" className="text-sm text-destructive">
          {errorMsg}
        </p>
      ) : null}
      <button type="submit" className="h-11 rounded-lg bg-primary px-4 text-base font-semibold text-primary-foreground hover:opacity-90">
        Masuk
      </button>
    </form>
  );
}

export default function UnlockPage(props: PageProps<"/unlock">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-16">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">Demo IGEN</h1>
        <p className="text-sm text-muted-foreground">Masukkan kode akses yang diberikan tim untuk membuka demo.</p>
      </div>
      <Suspense fallback={null}>
        <UnlockForm searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
