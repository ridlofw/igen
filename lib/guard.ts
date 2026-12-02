// RUPA — penjaga deploy publik (S11): passcode demo + pembatas laju sederhana per IP.
// Kode murni (hanya node:crypto) supaya bisa diuji di vitest; dipakai oleh proxy.ts dan app/api/unlock.
//
// Jujur soal batasnya: pembatas laju disimpan di MEMORI proses. Di Vercel setiap instance serverless
// punya Map sendiri dan bisa di-reset saat instance baru dibuat, jadi ini rem pengaman "sederhana"
// (mencegah loop tak sengaja / penyalahgunaan ringan), BUKAN perlindungan DDoS. Penghalang utama
// kuota AI = passcode + kuota harian Gemini + fallback ke fixture.
import { createHash, timingSafeEqual } from "node:crypto";

export const COOKIE_NAME = "igen-access";
export const COOKIE_MAX_AGE_S = 60 * 60 * 24 * 7;

/** Nilai cookie = hash dari passcode (passcode asli tidak pernah ada di cookie). */
export function accessToken(passcode: string): string {
  return createHash("sha256").update(`igen-demo-access:v1:${passcode}`).digest("hex");
}

/** Banding dua string dengan waktu konstan (lewat hash sehingga panjang tidak bocor). */
export function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function isValidAccess(cookieValue: string | undefined, passcode: string): boolean {
  if (!cookieValue || !passcode) return false;
  return safeEqual(cookieValue, accessToken(passcode));
}

/** Tujuan setelah buka kunci: hanya path lokal ("/x"), bukan "//host", "/\host", atau URL penuh. */
export function safeNext(next: unknown): string {
  if (typeof next !== "string") return "/";
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  if (/[\r\n]/.test(next)) return "/";
  if (next.startsWith("/unlock") || next.startsWith("/api/")) return "/";
  return next;
}

type HeaderGetter = { get(name: string): string | null };

/** IP klien. Di Vercel header x-vercel-forwarded-for / x-real-ip diisi platform (bukan klien). */
export function clientIp(h: HeaderGetter): string {
  const pick = (v: string | null) => v?.split(",")[0]?.trim() || "";
  return pick(h.get("x-vercel-forwarded-for")) || pick(h.get("x-real-ip")) || pick(h.get("x-forwarded-for")) || "unknown";
}

/** Pembatas laju jendela tetap, dalam memori. */
export class RateLimiter {
  private hits = new Map<string, { count: number; resetAt: number }>();
  constructor(
    readonly limit: number,
    readonly windowMs: number,
    private readonly maxKeys = 5000,
  ) {}

  /** Catat satu permintaan. `ok: false` bila sudah melewati batas jendela ini. */
  check(key: string, now = Date.now()): { ok: boolean; retryAfterS: number } {
    if (this.hits.size > this.maxKeys) this.sweep(now);
    const cur = this.hits.get(key);
    if (!cur || cur.resetAt <= now) {
      this.hits.set(key, { count: 1, resetAt: now + this.windowMs });
      return { ok: true, retryAfterS: 0 };
    }
    cur.count += 1;
    if (cur.count > this.limit) return { ok: false, retryAfterS: Math.max(1, Math.ceil((cur.resetAt - now) / 1000)) };
    return { ok: true, retryAfterS: 0 };
  }

  private sweep(now: number) {
    for (const [k, v] of this.hits) if (v.resetAt <= now) this.hits.delete(k);
    // Masih penuh (banyak IP berbeda)? buang yang tertua daripada membiarkan memori tumbuh.
    if (this.hits.size > this.maxKeys) {
      let n = this.hits.size - this.maxKeys;
      for (const k of this.hits.keys()) {
        this.hits.delete(k);
        if (--n <= 0) break;
      }
    }
  }
}

export type GuardEnv = {
  passcode: string;
  aiMode: string | undefined;
  production: boolean;
};

export type GuardDecision =
  | { action: "allow" }
  | { action: "redirect-unlock" }
  | { action: "api-401" }
  | { action: "api-503-no-passcode" };

const PUBLIC_API = new Set(["/api/health", "/api/unlock"]);

/**
 * Keputusan akses murni (tanpa I/O).
 * - Passcode terisi: semua halaman & API (kecuali /unlock, /api/unlock, /api/health) butuh cookie valid.
 * - Passcode kosong: terbuka (dev lokal) — KECUALI produksi + AI_MODE=live: API ditutup supaya key
 *   Gemini tidak pernah terbuka tanpa passcode karena lupa mengisi env.
 */
export function decideAccess(pathname: string, cookieValue: string | undefined, env: GuardEnv): GuardDecision {
  const isApi = pathname === "/api" || pathname.startsWith("/api/");
  if (pathname === "/unlock" || PUBLIC_API.has(pathname)) return { action: "allow" };
  if (!env.passcode) {
    if (isApi && env.production && env.aiMode === "live") return { action: "api-503-no-passcode" };
    return { action: "allow" };
  }
  if (isValidAccess(cookieValue, env.passcode)) return { action: "allow" };
  return isApi ? { action: "api-401" } : { action: "redirect-unlock" };
}
