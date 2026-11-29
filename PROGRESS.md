# RUPA — Progress Log
Catatan serah-terima antar sesi. **Tambahkan entri baru di bawah; jangan tulis ulang entri lama.**

---

## S0 — Persiapan & Scaffold (29 Nov 2026)
**Status:** scaffold selesai; cek model menunggu `.env.local` diisi user.

**Yang dikerjakan**
- Proyek lama IGen dipindah (bukan dihapus) ke `proyek/_arsip_igen_v1/`: `igen/`, `igen.zip`, `PROYEK_IGEN.md`, `igen_slide_presentasi.md`, `IGen_Slide_Presentasi.pptx`, `presentation_igen.html`, `presentation_igen.marp.md`, `assets/`, `verify_svgs.py`, `graphify-out/`, `online+retail+ii/`. Folder referensi dosen tidak disentuh.
- Scaffold: `npx create-next-app@latest rupa --ts --tailwind --eslint --app --no-src-dir --import-alias "@/*" --use-npm --disable-git --no-agent-feedback --yes` → **Next.js 16.4.6** (Turbopack), React 19.3, Tailwind 4.3.
- `npx shadcn@latest init -d` → preset default `base-nova` (komponen berbasis `@base-ui/react`, helper `cn` dari paket `cn` milik shadcn — bukan clsx/tailwind-merge). Membuat `components/ui/button.tsx`, `lib/utils.ts`, `components.json`.
- Dependency: `@google/genai@3.6.1`, `zod@4`, `zustand@5`, `culori`, `html-to-image`, `colorthief`, `motion`, `lucide-react`, `server-only`; dev: `vitest@5`.
- `docs/IMPLEMENTATION_PLAN.md` (dipindah dari `proyek/`), `CLAUDE.md` (isi persis dari brief S0), `.env.example` (Bagian 6.5), `scripts/check-models.mjs`, `app/api/health/route.ts`.

**Uji path (folder induk mengandung `!`)**
- `npm run build` ✅ dan `npm run dev` ✅ (`/` → 200, `/api/health` → `{"ok":true}`; `mode` muncul setelah `.env.local` ada). **Tidak ada error resolusi modul → `rupa/` TETAP di `D:\! Kuliah\...\proyek\rupa`**, tidak perlu pindah ke `D:\rupa`.

**Catatan penting untuk sesi berikutnya**
- **Next 16 ≠ Next yang dikenal data latihan.** Baca `node_modules/next/dist/docs/` sebelum menulis kode Next (lihat `AGENTS.md`, dibuat otomatis oleh create-next-app dan ditulis ulang oleh `next dev`; biarkan & commit apa adanya).
- `next.config.ts` mengaktifkan **`cacheComponents: true`** (default template). Akibatnya route handler `GET` yang tidak menyentuh data runtime **di-prerender saat build** (env ikut "terbekukan"). Untuk route yang harus dinamis, panggil `await connection()` dari `next/server` (contoh: `app/api/health/route.ts`). Route `POST` tidak terpengaruh.
- `@types/node` dinaikkan ke `^24` (default `^20` bentrok dengan peer dependency vitest 5; Node terpasang memang v24).
- `.gitignore`: aturan bawaan `.env*` diganti `.env` + `.env*.local` supaya `.env.example` ikut di-commit dan `.env.local` tetap diabaikan.
- Sintaks Gemini yang dipakai `check-models.mjs` (dari docs resmi, 29 Nov 2026): `new GoogleGenAI({ apiKey, apiVersion: "v1beta" })`; teks `ai.interactions.create({ model, input })` → `output_text`; skor `ai.decisions.create({ model, input, questions: { key: { type: "noul" | "choice" | "score", instructions, criteria? } } })` → `answers[key]`; grounding `tools: [{ type: "google_search" }]` → step `google_search_call` + anotasi `url_citation` (tidak ada `groundingMetadata`); TTS `input: [{ type: "user_input", content: [{ type: "text", text }] }]`, `response_format: { type: "audio" }`, `generation_config: { speech_config: [{ voice: "Kore" }] }` → `output_audio.data` (base64 WAV). Model Gemini 4 / 3.6+ mengabaikan `temperature/top_p/top_k` — jangan dikirim.

**Hasil `check-models`**
- _(menunggu: user mengisi `.env.local`, lalu `node scripts/check-models.mjs` dijalankan 1×)_

**Hasil `check-models` — 29 Nov 2026 (project AI Studio "rupa", free tier)**
Run penuh 1× (8 request), lalu uji ulang **hanya** `gemini-4-hydrogen` 1× karena 503 sementara.

| Peran | Model | Hasil | Waktu | Info |
|---|---|---|---|---|
| primary | `gemini-4-hydrogen` | ✅ OK (run ulang) | 12 dtk | run pertama: **503 "currently experiencing high demand"** (34 dtk, sudah termasuk retry otomatis SDK); run ulang tunggal OK |
| primary fb #1 | `gemini-3.8-flash` | ✅ OK | **±18 menit** | jawaban benar, tapi sangat lambat (kemungkinan retry/backoff SDK pada 503/429) |
| primary fb #2 | `gemini-3.6-flash` | ✅ OK | 4 dtk | |
| workhorse | `gemini-3.5-flash-lite` | ✅ OK | 3 dtk | |
| workhorse fb | `gemini-3.1-flash-lite` | ✅ OK | 4 dtk | |
| decision | `gemini-decision-1` | ✅ OK | 0,4 dtk | noul=0.99, confidence=0.99 |
| tts | `gemini-3.8-flash-lite-tts` | ✅ OK | 7 dtk | audio WAV ±44 KB |
| grounding | `gemini-2.5-flash-lite` + `google_search` | ✅ OK | 6 dtk | `google_search_call` ada, 3 `url_citation` → **grounding berfungsi; `MODEL_GROUNDING` tetap diisi** |

- `/api/health` dengan `.env.local` → `{"ok":true,"mode":"mock"}` ✅
- **Pelajaran untuk S2 (`lib/gemini.ts`):** model premium bisa 503 saat ramai, dan SDK default mencoba ulang hingga **5× dengan backoff** (`HttpRetryOptions`, delay maks 60 dtk) sehingga satu panggilan bisa makan belasan menit. Atur batas waktu + jumlah retry secara eksplisit (cek opsi `timeout`/`maxRetries` per-request di typings `@google/genai`), lalu lompat ke fallback berikutnya alih-alih menunggu. Ini memperkuat aturan fallback berantai di Bagian 6.2.
- `check-models.mjs` kini menerima argumen nama model untuk uji ulang tertentu: `node scripts/check-models.mjs gemini-4-hydrogen`.
- Insiden: user sempat menempel API key ke `.env.example` (file ter-commit). Tidak pernah ter-commit; file dipulihkan dengan `git restore`, key lama dicabut dan diganti key baru di `.env.local`. **Catatan:** `.env.local` saat ini berisi 2 baris `GEMINI_API_KEY` terisi; yang dipakai adalah baris **terakhir** (perilaku parser script & Next.js). Sebaiknya user menyisakan satu baris.

**Status akhir S0:** ✅ semua Kriteria Selesai terpenuhi (dev+build lulus di path `!`, `/api/health` OK, hydrogen/flash-lite/decision OK, grounding dicatat, commit ada).
