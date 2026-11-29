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
