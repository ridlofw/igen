// POST /api/unlock — cek kode akses demo lalu pasang cookie (isi = hash, bukan kode). Lajunya dibatasi di proxy.ts.
import { NextResponse } from "next/server";
import { accessToken, COOKIE_MAX_AGE_S, COOKIE_NAME, safeEqual, safeNext } from "@/lib/guard";

export async function POST(request: Request) {
  const passcode = process.env.DEMO_PASSCODE ?? "";
  const form = await request.formData().catch(() => null);
  const code = form?.get("code");
  const next = safeNext(form?.get("next"));

  const ok = passcode !== "" && typeof code === "string" && safeEqual(code.trim(), passcode);
  if (!ok) {
    const url = new URL("/unlock", request.url);
    url.searchParams.set("error", "1");
    if (next !== "/") url.searchParams.set("next", next);
    return NextResponse.redirect(url, 303);
  }

  const res = NextResponse.redirect(new URL(next, request.url), 303);
  const https = (request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol).startsWith("https");
  res.cookies.set(COOKIE_NAME, accessToken(passcode), {
    httpOnly: true,
    sameSite: "lax",
    secure: https,
    path: "/",
    maxAge: COOKIE_MAX_AGE_S,
  });
  return res;
}
