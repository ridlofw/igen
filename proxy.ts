// RUPA — proxy (Next 16; dulu "middleware"). Menjaga deploy publik: passcode demo + rate limit per IP di /api/*.
// Logika murni ada di lib/guard.ts (diuji di vitest). Proxy berjalan di Node runtime (jangan set `runtime`).
import { NextResponse, type NextRequest } from "next/server";
import { clientIp, COOKIE_NAME, decideAccess, RateLimiter } from "@/lib/guard";

const perMinute = Math.max(1, Number(process.env.RATE_LIMIT_PER_MIN) || 40);
const apiLimiter = new RateLimiter(perMinute, 60_000);
// Tebakan passcode: jauh lebih ketat daripada API biasa.
const unlockLimiter = new RateLimiter(10, 5 * 60_000);

const json = (body: unknown, status: number, headers?: Record<string, string>) =>
  NextResponse.json(body, { status, headers });

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const ip = clientIp(request.headers);

  if (pathname === "/api/unlock") {
    const r = unlockLimiter.check(`unlock:${ip}`);
    if (!r.ok) {
      const headers = { "Retry-After": String(r.retryAfterS) };
      if (request.headers.get("accept")?.includes("text/html")) {
        const url = new URL("/unlock", request.url);
        url.searchParams.set("error", "rate");
        return NextResponse.redirect(url, { status: 303, headers });
      }
      return json({ error: "Terlalu banyak percobaan kode. Tunggu beberapa menit lalu coba lagi." }, 429, headers);
    }
    return NextResponse.next();
  }

  const decision = decideAccess(pathname, request.cookies.get(COOKIE_NAME)?.value, {
    passcode: process.env.DEMO_PASSCODE ?? "",
    aiMode: process.env.AI_MODE,
    production: process.env.NODE_ENV === "production",
  });

  switch (decision.action) {
    case "redirect-unlock": {
      const url = new URL("/unlock", request.url);
      if (pathname !== "/") url.searchParams.set("next", pathname + request.nextUrl.search);
      return NextResponse.redirect(url);
    }
    case "api-401":
      return json({ error: "Akses ditolak. Buka kembali halaman demo dan masukkan kode akses." }, 401);
    case "api-503-no-passcode":
      return json({ error: "Server demo belum dikunci dengan kode akses, jadi fitur AI dimatikan demi keamanan." }, 503);
    case "allow":
      break;
  }

  if (pathname.startsWith("/api/") && pathname !== "/api/health") {
    const r = apiLimiter.check(`api:${ip}`);
    if (!r.ok) {
      return json({ error: "Terlalu banyak permintaan dalam waktu singkat. Tunggu sebentar lalu coba lagi." }, 429, { "Retry-After": String(r.retryAfterS) });
    }
  }
  return NextResponse.next();
}

export const config = {
  // Aset statis Next (font next/font ada di _next/static) dan favicon tidak perlu dijaga.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
