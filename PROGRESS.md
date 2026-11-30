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

---

## S1 — Spike Ekspor Poster PNG — SELESAI 29 Nov 2026 ±22.00
- **Dibuat/diubah:** `lib/fonts.ts` (12 font kurasi via `next/font/google`, `FONT_OPTIONS {id,label,cssVar,role,family,weights}`, `fontVariables`, `getFont()`, `fontVar()`), `app/layout.tsx` (semua variable font dipasang di `<html>`, `lang="id"`, title "RUPA"), `components/poster/PosterCanvas.tsx` (node asli 1080×1080 / 1080×1920, `size: "feed"|"story"`, tampil mengecil via `transform: scale()` di **pembungkus**, `ref` ke node asli), `components/poster/exportPng.ts` (`posterToPng(node, {size})`, `downloadDataUrl()`), `app/spike/page.tsx` + `public/spike/produk-contoh.jpg` (poster contoh Playfair Display + Lato + 1 foto, tombol "Unduh PNG", pratinjau hasil + ukuran, ganti foto).
- **Hasil uji (browser, dev `:3100` dan produksi `build`+`start` `:3200`):** PNG feed **1080×1080**, story **1080×1920**, ±100 ms. Font benar pada panggilan **pertama** setelah muat ulang (tidak ada race panggilan pertama; panggilan ke-1 dan ke-2 identik piksel). Pembanding `skipFonts: true` menghasilkan font fallback (serif) → penyematan font memang bekerja. **Tidak perlu `next/og`/Satori.**
- **Keputusan/deviasi dari plan:**
  - Ekspor dilakukan di `components/poster/exportPng.ts` (bukan `lib/export.ts`) agar tetap di wilayah file S1. S5/S8 tinggal impor `posterToPng`.
  - Urutan ekspor: `document.fonts.load()` untuk setiap kombinasi style/weight/family yang dipakai di node → `document.fonts.ready` → `img.decode()` → `getFontEmbedCSS(node)` → `toPng(node, { width, height, canvasWidth, canvasHeight, pixelRatio: 1, skipAutoScale: true, style: { transform: "none" }, fontEmbedCSS })`.
  - Semua font brand `preload: false` (12 font tidak di-preload di tiap halaman).
  - `id`/`label` font = string persis enum `HEADING_FONTS`/`BODY_FONTS` S2 (`"Playfair Display"`, `"Baloo 2"`, dst.). CSS variable: `--font-fraunces`, `--font-dm-sans`, `--font-baloo-2`, `--font-playfair-display`, `--font-lora`, `--font-bebas-neue`, `--font-nunito`, `--font-inter`, `--font-poppins`, `--font-lato`, `--font-work-sans`, `--font-montserrat`.
  - Bobot font non-variabel: Lato 400/700, Poppins 400/600/700, Bebas Neue 400. Italic **tidak** dimuat (jangan pakai `font-style: italic` di poster; hasilnya italic sintetis).
- **Masalah diketahui / jebakan:**
  - ⚠️ **Jangan pakai opsi `preferredFontFormat` di html-to-image 1.11.13**: regex global (`lastIndex`) di `filterPreferredFontFormat` menghapus `src` sebagian `@font-face` → PNG keluar dengan Times. Ini terjadi di percobaan pertama S1.
  - ⚠️ Di Next 16, nama `font-family` dari `next/font` **tidak di-hash** (mis. `"Playfair Display"`). Di laptop dev, **Playfair Display dan Bebas Neue terpasang di Windows**, jadi untuk dua font itu uji "tanpa font" bisa lolos palsu karena dipakai font sistem. Uji yang sah memakai font yang tidak terpasang (Lato, Fraunces): keduanya tersemat benar di PNG.
  - `app/globals.css` (bawaan shadcn) berisi `--font-sans: var(--font-sans)` (merujuk diri sendiri) → font UI jatuh ke default browser (serif). Bukan cakupan S1; perbaiki di sesi UI (S3), mis. `--font-sans: var(--font-geist-sans)`.
  - Uji unduh asli di **jendela incognito** perlu dilakukan user (sesi ini tidak mengklik unduh di browser).
- **Catatan untuk sesi berikutnya:** S8 memakai `PosterCanvas` + `posterToPng`; pasang font lewat `fontVar(brand.headingFont)`. Pakai `<img>` biasa (bukan `next/image`) di dalam poster. `app/spike/` + `public/spike/` dihapus di S11. Halaman spike punya hook uji `window.__spikeExport({size, skipFonts})`. Konfigurasi preview dev/prod ada di `proyek/.claude/launch.json` (port 3100/3200; port 3000 dipakai proses lain di laptop ini).

---

## S3 — Wizard + Pilih Konsep — SELESAI 30 Nov 2026
**Catatan awal:** saat S3 dimulai, **S2 belum di-commit dan belum punya entri di PROGRESS.md** (sesi S2 berhenti di tengah uji live). Kode S2 yang ada (`lib/schemas.ts`, `lib/brand.ts`, `/api/brand/expand`, fixture ringan) menunjukkan **Rencana B**, jadi S3 dibangun di atas Rencana B. S3 tidak mengubah satu pun file S2.

- **Dibuat:**
  - `lib/store.ts` — Zustand + persist (`localStorage`, key `rupa-store`, versi 1): `brands` (Record per id 8 karakter), `activeBrandId`, `credits` (awal **10**, paket `"gratis"`, Bagian 5.2; logika potong kredit belum ada), `plan`, `addBrand` (otomatis membuat versi "Versi awal" + jadi brand aktif), `updateBrand`, `saveVersion`, plus `wizardDraft`/`wizardStep` (draf tidak hilang saat reload) dan `concepts` (hasil `/api/brand/concepts` terakhir → `/concepts` bisa di-reload tanpa memanggil AI lagi).
  - `StoredBrand` = `{ id, name, answers (WizardAnswers asli), concept (BrandConceptLight terpilih), kit (BrandKit), source, versions[] }`. **S4/S7 pakai `answers`** (mis. gaya bahasa untuk skor).
  - `lib/wizard.ts` — 10 langkah (Bagian 4.1), validasi per langkah memakai `WizardAnswers.shape[field]` (tidak menduplikasi aturan Zod), label bahasa awam untuk enum, data kartu mood, `sampleCaption()`.
  - `lib/brand-client.ts` — `fetchConcepts`, `fetchBrandKit` (POST `/api/brand/expand`), pesan error ramah (`FriendlyError`), dan jalur **"Pakai contoh"** tanpa server: `exampleConcepts()` / `exampleBrandKit()` merakit fixture Kopi Senja di browser via `lib/brand.ts` (selalu `source: "mock"`).
  - `components/BrowserOnly.tsx` — pembungkus `<Suspense>` + `use(browser())` (React 19.3, docs Next 16 `single-page-applications.md`) untuk halaman yang membaca store → tidak ada hydration mismatch. **Pakai ini di setiap halaman baru yang membaca store.**
  - `components/brand/SourceBanner.tsx` — banner "Mode contoh: hasil ini bukan dari AI untuk brand-mu." muncul bila `source !== "live"` (teks beda untuk `mock` vs `fallback`). Dipakai ulang di halaman berikutnya.
  - `components/wizard/` — `Wizard.tsx` (1 pertanyaan per layar, progress bar, Kembali/Lanjut lengket di bawah, Enter = lanjut, "Isi dengan contoh Kopi Senja", "Mulai dari awal", loading + error ramah + "Coba lagi"/"Pakai contoh"), `ColorStep.tsx` (unggah logo → colorthief `getPalette` di browser, warna dominan yang berwarna dipilih otomatis, swatch bisa diketuk; color picker; lewati = `null`; gambar logo **tidak** disimpan), `ConceptsLoading.tsx` (pesan bergilir + progres asimtotik, tombol Batal = abort), `controls.tsx`.
  - `components/brand/ConceptCard.tsx`, `ConceptPoster.tsx` (mini poster memakai `PosterCanvas` S1 1080×1080, lebar mengikuti kartu via ResizeObserver; kontras teks dijaga `ensureContrast`), `ConceptsView.tsx`.
  - `app/wizard/page.tsx`, `app/concepts/page.tsx`, `app/brand/[id]/page.tsx` (**placeholder** — hanya konfirmasi tersimpan + palet; editor = S4).
- **Diubah:** `app/globals.css` — `--font-sans: var(--font-geist-sans)` (titipan S1; sebelumnya merujuk diri sendiri → UI serif).
- **Alur (Rencana B):** wizard → POST `/api/brand/concepts` → `/concepts` (3 kartu: mini poster, palet 5 warna + hex, contoh font judul/isi, 3 kata sifat tone, contoh caption) → "Pilih ini" → POST `/api/brand/expand` (loading di tombol) → `addBrand` → `/brand/[id]`. Panggilan AI hanya dari klik, tidak pernah dari `useEffect`.
- **Keputusan:**
  - **Contoh caption di kartu disusun KODE** (tagline konsep + pembeda produk dari wizard + CTA sesuai gaya bahasa + hashtag nama usaha), bukan AI — konsep ringan Rencana B tidak membawa caption dan "3 konsep = 1 panggilan". Caption asli dibuat di S7.
  - Gambar kartu mood dirender kode (palet `buildPalette` + "Aa" font mood), tanpa file gambar.
  - Kartu konsep: 1 kolom (maks 576 px) di bawah 1024 px, 3 kolom berdampingan mulai 1024 px.
  - Error saat "Pilih ini" tampil **di dalam kartu yang dipilih** (Coba lagi / Pakai contoh).
- **Hasil uji (AI_MODE=mock):** wizard diisi manual 10 langkah "Kopi Senja" (validasi tiap langkah, batas 3 sifat, unggah logo uji → warna dominan terpilih, Lewati) → loading → 3 konsep + banner → reload `/concepts` tidak memanggil API lagi → error jaringan buatan pada "Pilih ini" → pesan ramah di kartu → Coba lagi → tersimpan & pindah ke `/brand/<id>` (mood/font/palet terkunci dari konsep yang dipilih, 1 versi, kredit 10) → reload tetap ada. Error server buatan di wizard → layar error → "Pakai contoh" → `/concepts` + banner. Mobile 375 px: semua langkah wizard & `/concepts` tanpa scroll horizontal. Produksi (`build` + `start` :3200): alur lengkap OK, konsol bersih. vitest 61/61, lint, build lulus (`/brand/[id]` = Partial Prerender).
- **Catatan untuk sesi berikutnya:**
  - S4: baca brand dengan `useRupaStore((s) => s.brands[id])` di dalam `BrowserOnly`; simpan perubahan via `updateBrand`, snapshot via `saveVersion`. Kredit belum dikurangi di mana pun.
  - Unggah logo di browser pane diuji dengan menyuntikkan `File` ke `<input id="logo-upload">`; unggah lewat dialog file sungguhan belum diuji manual.
  - Halaman landing `/` masih template Next (S10).
