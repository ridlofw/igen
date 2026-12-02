// @vitest-environment node
import { describe, expect, it } from "vitest";
import { accessToken, clientIp, decideAccess, isValidAccess, RateLimiter, safeEqual, safeNext } from "./guard";

const env = (over: Partial<Parameters<typeof decideAccess>[2]> = {}) => ({ passcode: "rahasia", aiMode: "mock", production: true, ...over });

describe("passcode / cookie", () => {
  it("token berupa hash, bukan passcode asli, dan stabil", () => {
    const t = accessToken("rahasia");
    expect(t).toMatch(/^[0-9a-f]{64}$/);
    expect(t).not.toContain("rahasia");
    expect(accessToken("rahasia")).toBe(t);
    expect(accessToken("lain")).not.toBe(t);
  });
  it("isValidAccess hanya menerima token yang cocok", () => {
    const t = accessToken("rahasia");
    expect(isValidAccess(t, "rahasia")).toBe(true);
    expect(isValidAccess("rahasia", "rahasia")).toBe(false); // passcode mentah bukan cookie valid
    expect(isValidAccess(undefined, "rahasia")).toBe(false);
    expect(isValidAccess(t, "")).toBe(false);
    expect(isValidAccess(t.slice(0, 10), "rahasia")).toBe(false);
  });
  it("safeEqual", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });
});

describe("safeNext — hanya path lokal", () => {
  it("menerima path lokal", () => {
    expect(safeNext("/studio/ideas")).toBe("/studio/ideas");
    expect(safeNext("/brand/abc?x=1")).toBe("/brand/abc?x=1");
  });
  it("menolak open redirect & nilai aneh", () => {
    for (const bad of ["//evil.com", "https://evil.com", "/\\evil.com", "evil", "", null, undefined, 5, "/a\r\nSet-Cookie: x=1", "/unlock", "/api/script"]) {
      expect(safeNext(bad)).toBe("/");
    }
  });
});

describe("clientIp", () => {
  const h = (o: Record<string, string>) => ({ get: (k: string) => o[k.toLowerCase()] ?? null });
  it("urutan: x-vercel-forwarded-for → x-real-ip → x-forwarded-for (entri pertama)", () => {
    expect(clientIp(h({ "x-vercel-forwarded-for": "1.1.1.1", "x-real-ip": "2.2.2.2" }))).toBe("1.1.1.1");
    expect(clientIp(h({ "x-real-ip": "2.2.2.2" }))).toBe("2.2.2.2");
    expect(clientIp(h({ "x-forwarded-for": "3.3.3.3, 4.4.4.4" }))).toBe("3.3.3.3");
    expect(clientIp(h({}))).toBe("unknown");
  });
});

describe("RateLimiter", () => {
  it("lolos sampai batas, lalu menolak dengan retryAfter, lalu reset setelah jendela", () => {
    const rl = new RateLimiter(3, 1000);
    expect(rl.check("a", 0).ok).toBe(true);
    expect(rl.check("a", 10).ok).toBe(true);
    expect(rl.check("a", 20).ok).toBe(true);
    const r = rl.check("a", 30);
    expect(r.ok).toBe(false);
    expect(r.retryAfterS).toBeGreaterThanOrEqual(1);
    expect(rl.check("b", 40).ok).toBe(true); // IP lain tidak terpengaruh
    expect(rl.check("a", 1001).ok).toBe(true); // jendela baru
  });
  it("memori dibatasi (maxKeys)", () => {
    const rl = new RateLimiter(5, 10_000, 10);
    for (let i = 0; i < 100; i++) rl.check(`ip${i}`, 0);
    // @ts-expect-error akses privat hanya untuk uji
    expect(rl.hits.size).toBeLessThanOrEqual(11);
  });
});

describe("decideAccess", () => {
  it("passcode terisi: halaman & API butuh cookie", () => {
    expect(decideAccess("/", undefined, env()).action).toBe("redirect-unlock");
    expect(decideAccess("/studio/ideas", "salah", env()).action).toBe("redirect-unlock");
    expect(decideAccess("/api/script", undefined, env()).action).toBe("api-401");
    expect(decideAccess("/api/script", accessToken("rahasia"), env()).action).toBe("allow");
    expect(decideAccess("/studio/ideas", accessToken("rahasia"), env()).action).toBe("allow");
  });
  it("/unlock, /api/unlock, /api/health selalu terbuka", () => {
    for (const p of ["/unlock", "/api/unlock", "/api/health"]) expect(decideAccess(p, undefined, env()).action).toBe("allow");
  });
  it("passcode kosong: terbuka di dev / mode mock", () => {
    expect(decideAccess("/", undefined, env({ passcode: "", production: false, aiMode: "live" })).action).toBe("allow");
    expect(decideAccess("/api/script", undefined, env({ passcode: "", production: true, aiMode: "mock" })).action).toBe("allow");
  });
  it("passcode kosong + produksi + live: API ditutup (key tidak boleh terbuka), halaman tetap boleh", () => {
    expect(decideAccess("/api/script", undefined, env({ passcode: "", aiMode: "live" })).action).toBe("api-503-no-passcode");
    expect(decideAccess("/api/health", undefined, env({ passcode: "", aiMode: "live" })).action).toBe("allow");
    expect(decideAccess("/pricing", undefined, env({ passcode: "", aiMode: "live" })).action).toBe("allow");
  });
});
