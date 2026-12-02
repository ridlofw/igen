# Dokumentasi Teknis & Produk — IGEN (d/h RUPA)

**Brand Kit Generator + On-Brand Content Studio untuk UMKM Indonesia**  
*Mata Kuliah: Pemasaran dan Pelanggan berbasis AI — Universitas Gadjah Mada (Semester 5)*

---

## Daftar Isi
1. [Ringkasan Eksekutif & Posisi Produk](#1-ringkasan-eksekutif--posisi-produk)
2. [Sejarah Pivot Produk (`IGen v1` → `IGEN`)](#2-sejarah-pivot-produk-igen-v1--igen)
3. [Alur Pengguna & Modul Aplikasi](#3-alur-pengguna--modul-aplikasi)
4. [Arsitektur Teknis & Prinsip Rekayasa](#4-arsitektur-teknis--prinsip-rekayasa)
5. [Lapisan AI: Google Gemini API & Model Routing](#5-lapisan-ai-google-gemini-api--model-routing)
6. [Mesin Deterministik (Kode Menghitung & Merender)](#6-mesin-deterministik-kode-menghitung--merender)
7. [Data Kurasi Lokal & Penyimpanan Browser](#7-data-kurasi-lokal--penyimpanan-browser)
8. [Keamanan Demo Publik (`proxy.ts` & `lib/guard.ts`)](#8-keamanan-demo-publik-proxyts--libguardts)
9. [Model Bisnis, Simulasi Kredit, & Unit Economics](#9-model-bisnis-simulasi-kredit--unit-economics)
10. [Referensi Struktur Direktori, Rute Halaman, & API](#10-referensi-struktur-direktori-rute-halaman--api)
11. [Pengujian, Variabel Environment, & Deployment](#11-pengujian-variabel-environment--deployment)
12. [Batasan MVP & Roadmap Pengembangan](#12-batasan-mvp--roadmap-pengembangan)

---

## 1. Ringkasan Eksekutif & Posisi Produk

**IGEN** *(dibangun dengan nama kerja awal `RUPA`)* adalah aplikasi web SaaS (*Next.js App Router*) yang membantu pelaku **UMKM Indonesia** membangun identitas brand yang terstruktur dan memproduksi konten pemasaran yang selalu seragam—tanpa membutuhkan keahlian desain grafis maupun kemampuan menulis *prompt* AI.

> **Positioning:** *"Gemini adalah mesinnya, IGEN adalah mobilnya: struktur, memori brand, konsistensi output, dan workflow yang membuat UMKM punya konten yang selalu senada."*

### Tiga Pilar Prinsip Teknis
1. **AI memilih dari opsi terkurasi:** Pilihan font (12 Google Fonts), mood (6 suasana), gaya foto (5 gaya), dan audio video (enum genre/suasana/tempo) dikunci di skema Zod sehingga setiap keluaran AI pasti valid dan bisa dirender UI.
2. **Kode yang menghitung, AI yang menyarankan:** Harmoni warna OKLCH, skor keterbacaan WCAG 2.1, pembobotan skor konsistensi, serta durasi storyboard dihitung secara deterministik oleh TypeScript—bukan ditebak oleh LLM.
3. **Kode yang merender poster, bukan image generator:** Poster **1080×1080** dan **1080×1920** dirender langsung dari komponen React ke PNG via `html-to-image` untuk menjamin kode HEX, tipografi, logo, dan teks bebas *typo* dengan biaya server mendekati Rp0.

---

## 2. Sejarah Pivot Produk (`IGen v1` → `IGEN`)

| Dimensi | Versi Lama (`_arsip_igen_v1/`) | Versi Final (`igen/`) |
| --- | --- | --- |
| **Fokus Masalah** | Memprediksi probabilitas *engagement* pra-tayang dari metadata (jam, hari, platform, provinsi) | Membangun Brand Kit dan menghasilkan konten (ide, caption, poster, naskah video) yang konsisten |
| **Stack** | Python Streamlit + 6 model ML/DL (`LogReg`, `RF`, `XGBoost`, `LightGBM`, `MLP`, `PyTorch LSTM`) | **Next.js 16.4.6** + TypeScript + Tailwind CSS 4 + **Google Gemini API** (`Interactions` & `Decisions`) |
| **Pemicu Pivot** | Masukan dosen bahwa skor probabilitas abstrak tidak menyelesaikan kebutuhan UMKM menghasilkan aset nyata yang rapi dan seragam | Perancangan ulang total dengan wizard bahasa awam, memori Brand Kit persisten, dan rendering kode |

---

## 3. Alur Pengguna & Modul Aplikasi

```text
[Landing /] ──► [Wizard 10 Langkah /wizard] ──► [3 Konsep /concepts]
     │                                                    │
     └─ "Coba contoh Kopi Senja"                          ▼
                │                               [Brand Kit Hub /brands]
                ▼                                         │
        [Editor Brand Kit /brand/[id]] ◄──────────────────┘
          ├── Edit manual gratis (Strategi, Verbal, Visual, Aturan)
          ├── "Perbaiki dengan AI" per bagian (11 target)
          ├── Snapshot & pulihkan riwayat versi
          └── Guideline & 7 Ekspor (/guideline, /print)
                │
                ├──► [Ide, Caption & Skor (/studio/ideas)]
                ├──► [Poster Studio PNG (/studio/poster)]
                └──► [Naskah Video 15-30 dtk (/studio/video)]
```

### 3.1 Brand Kit Studio
- **Wizard 10 Langkah (`/wizard`, `lib/wizard.ts`, `components/wizard/Wizard.tsx`):**
  1. Nama usaha (`businessName`)
  2. Produk utama & kisaran harga (`murah | menengah | premium`)
  3. Target pembeli: usia (`<18`, `18-24`, `25-34`, `35-44`, `45+`), gender, area (`kota | desa | keduanya`), segmen
  4. 3 sifat kepribadian brand dari 12 kartu (`Ramah`, `Hangat`, `Lucu`, `Santai`, `Percaya diri`, `Berani`, `Elegan`, `Tulus`, `Kreatif`, `Cerdas`, `Energik`, `Tenang`)
  5. Suasana visual (`6 mood`: *Hangat & Rumahan*, *Minimalis Bersih*, *Ceria & Colorful*, *Elegan & Mewah*, *Natural & Organik*, *Bold & Streetwear*)
  6. Warna dasar: unggah logo untuk ekstraksi warna dominan otomatis di browser (`colorthief`), pilih warna manual, atau lewati
  7. Inspirasi gaya / pesaing (opsional)
  8. Gaya bahasa sosmed (`formal | santai | gaul | campur_daerah`)
  9. Platform jualan utama (`instagram | tiktok | shopee | wa_story`)
  10. Keunggulan pembeda produk (`differentiator`)
- **3 Konsep & Perluasan (`Rencana B`, `/concepts`):**
  - `POST /api/brand/concepts` meminta **3 konsep ringan** sekaligus dalam 1 panggilan model utama, dilengkapi mini poster dan contoh caption rakitan kode (`sampleCaption`).
  - Saat pengguna memilih satu konsep, `POST /api/brand/expand` memperluasnya menjadi `BrandKit` penuh sambil **mengunci** mood, pasangan font, warna dasar, kata sifat tone, dan tagline dari konsep pilihan agar identitas visual tidak berubah tiba-tiba (`assembleBrandKit` di `lib/brand.ts`).
- **Workspace Hub (`/brands`, `components/brand/BrandsHub.tsx`):**
  - Dilindungi gerbang login simulasi `DemoAuthGate` & `DemoLoginModal` (Mode Demo lokal tanpa akun server) dan menampilkan daftar seluruh Brand Kit tersimpan, penanda brand aktif, pintasan studio, impor `.json`, serta hapus 2 langkah.
- **Editor Visual (`/brand/[id]`, `components/brand/BrandEditor.tsx`):**
  - 4 tab: **Strategi** (positioning, value proposition, archetype, 1–2 persona), **Verbal** (tone, 3 tagline, kata dianjurkan/dihindari, hashtag dengan hashtag brand terkunci di indeks 0, contoh do/don't), **Visual** (palet 5 warna + cek WCAG *live*, 12 font kurasi, mood, gaya foto, elemen grafis), dan **Aturan** (do/don't visual).
  - **Perbaiki dengan AI (`lib/refine.ts`):** 11 target granular (`positioning`, `archetype`, `personas`, `tone`, `taglines`, `words`, `hashtags`, `examples`, `color`, `imagery`, `rules`) hanya memperbarui bagian yang diminta.

### 3.2 Brand Guideline & Ekspor (`lib/export.ts`)
Halaman `/brand/[id]/guideline` dan `/brand/[id]/print` (layout cetak A4 `@media print` dengan `print-color-adjust: exact`) menyediakan 7 format ekspor:
1. **Ringkasan 1 Halaman (`.png`)** — kanvas `1080×1920`, tersedia gratis (berwatermark *"Dibuat dengan IGEN"* di paket Gratis).
2. **PDF Brand Guideline** — halaman cetak terformat untuk desainer/percetakan.
3. **AI Prompt Pack (`.md`)** — instruksi brand siap tempel ke ChatGPT/Gemini/Claude (diakhiri *"Selalu ikuti panduan ini."*).
4. **Data Brand Kit (`.json`)** — menyertakan seluruh `StoredBrand` dan riwayat versi (`app: "igen"`, `schemaVersion: 1`; fungsi impor `importBrandFromJson` menerima skema `"igen"` maupun legacy `"rupa"` hingga batas ukuran 5 MB).
5. **CSS Variables (`.css`)** — `:root { --brand-primary ... --brand-font-heading }`.
6. **Tailwind v4 Tokens (`.css`)** — blok `@theme` + komentar `theme.extend` Tailwind 3.
7. **Daftar untuk Canva (`.txt`)** — daftar HEX + nama font untuk Canva Brand Kit.

### 3.3 Content Studio
- **Ide, Caption & Brand Consistency Score (`/studio/ideas`):**
  - **Trend Matcher (`POST /api/trends/rank`):** Menyaring kandidat tren sesuai platform, menilainya melalui **1 panggilan Decisions API** (rubrik 4 level), lalu mengurutkan 5 teratas dengan bobot kode **80% skor Decisions + 20% kecocokan kategori usaha** (`lib/rank.ts`). Tersedia pula opsi **cek tren terkini (`POST /api/trends/live`)** memakai grounding Google Search.
  - **Generator Ide (`POST /api/ideas`):** Menghasilkan 6 ide konten (`ContentIdea`) yang memadukan Brand Kit, 5 tren teratas, dan momen kalender Indonesia terpilih (tervalidasi di server berdasarkan ID).
  - **Caption Builder & Consistency Score (`POST /api/caption`, `POST /api/score`):** Menghasilkan caption + CTA + hashtag (dengan heuristik panjang di `CAPTION_LENGTH`), lalu menilai keselarasan caption terhadap Brand Kit pada skala **0–100**.
- **Poster Studio (`/studio/poster`, `lib/poster.ts`, `components/poster/`):**
  - 3 template desain (`promo`, `quote`, `product`) atau mode campur (`mix`), dalam ukuran **Feed (`1080×1080`)** dan **Story (`1080×1920`)**.
  - Menjaga margin aman 80 px (7,4%), zona aman Story (200 px atas / 240 px bawah), pita watermark 100 px selalu di luar frame konten, kontras teks minimal **4,5:1**, teks dapat disunting langsung (*inline `contentEditable`*), auto-fit ukuran font via *binary search* agar teks tidak terpotong, upload foto produk & logo di memori, serta tombol salin *prompt* gambar AI.
- **Naskah Video (`/studio/video`, `lib/video.ts`):**
  - Storyboard video vertikal **15–30 detik** (`3–6` adegan) dengan adegan pertama (*hook*) ≤ **3 detik** (≤ 12 kata), teks layar ≤ 8 kata per adegan, perhitungan linimasa otomatis oleh kode (`sceneTimeline`), 5 pengecekan otomatis (`checkScript`: durasi total, hook, kecepatan voice over ~3 kata/detik, kata terlarang, hashtag brand), saran audio bebas hak cipta dari enum terkurasi, dan ekspor `.md`.

---

## 4. Arsitektur Teknis & Prinsip Rekayasa

### Stack Teknologi
- **Framework:** Next.js `16.4.6` (App Router, Turbopack, `cacheComponents: true`, `partialPrefetching: true`)
- **UI & Styling:** React `19.3.0`, TypeScript `5`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), shadcn (`@base-ui/react`), `lucide-react` `1.84.0`, `motion` `14.14.0`
- **AI SDK & Validasi:** `@google/genai` `3.6.1`, `zod` `4.6.7`, `server-only`
- **State & Utilitas:** `zustand` `5.1.0` (`persist`), `culori` `4.0.2`, `colorthief` `3.5.0`, `html-to-image` `1.11.13`
- **Pengujian & Runtime:** Vitest `5.1.2`, ESLint `9`, Node.js `24.x`

### Cache Components & Hydration Safety
- Karena `next.config.ts` mengaktifkan `cacheComponents: true`, route `GET /api/health` memanggil `await connection()` dari `next/server` agar `process.env` dibaca pada waktu request, bukan dibekukan saat build.
- Komponen yang membaca `localStorage` dibungkus `BrowserOnly` (`components/BrowserOnly.tsx`) menggunakan `use(browser(...))` dari `react-dom` (React 19.3) + `<Suspense>` agar HTML prerender server cocok dengan hidrasi browser tanpa *mismatch*.

---

## 5. Lapisan AI: Google Gemini API & Model Routing

Seluruh pemanggilan Gemini dikapsulasi secara eksklusif di server (`lib/gemini.ts` dengan `import "server-only"`), tanpa pernah membocorkan `GEMINI_API_KEY` ke client.

### 5.1 Protokol SDK (`@google/genai@3.6.1`, `apiVersion: "v1beta"`)
- **Teks & JSON Terstruktur (`generateJson`):** Memakai **Interactions API** (`client.interactions.create`) dengan `response_format: { type: "text", mime_type: "application/json", schema }` dan `store: false`. Skema Zod diubah via `z.toJSONSchema` dan disederhanakan (`STRIP_KEYS` menghapus `$schema`, `minItems`, `maxItems`, `minLength`, `maxLength`, `pattern`, dll.) agar grammar model tetap ringkas, lalu keluaran model dinormalisasi dan divalidasi ulang oleh Zod ketat.
- **Skor & Peringkat (`decide`):** Memakai **Decisions API** (`client.decisions.create`) dengan pertanyaan bertipe `score`, `noul`, atau `choice` yang mengembalikan distribusi probabilitas terkalibrasi + *confidence*.
- **Tren Terkini (`searchGrounded`):** Memakai Interactions API dengan `tools: [{ type: "google_search" }]`, mengekstrak `url_citation` dari `steps`, lalu memformat hasilnya via `generateJson`.

### 5.2 Routing Model, Budget Waktu, & Fallback Berantai

| Peran / Tugas | Env Var Utama | Cadangan Model | Kuota Free Tier (RPD) | Budget / Fallback |
| --- | --- | --- | --- | --- |
| **3 Konsep Brand** | `MODEL_PRIMARY` (`gemini-4-hydrogen`) | `MODEL_PRIMARY_FALLBACKS` (`gemini-3.8-flash,gemini-3.6-flash`) | 20 / model | Budget 50 dtk → fixture `concepts.json` |
| **Expand, Refine, Ide, Caption, Headline, Video** | `MODEL_WORKHORSE` (`gemini-3.5-flash-lite`) | `MODEL_WORKHORSE_FALLBACKS` (`gemini-3.1-flash-lite`) | 500 / model | Budget 40–50 dtk → fixture terkait |
| **Brand Score & Trend Matcher** | `MODEL_DECISION` (`gemini-decision-1`) | — | 10.000 | Budget 20–25 dtk → fallback deterministik |
| **Cek Tren Live** | `MODEL_GROUNDING` (`gemini-2.5-flash-lite`) | — | 20 | Budget 25 dtk → fallback 20 tren kurasi |

### 5.3 Keandalan, Anti-Injeksi, & Banner Transparansi
- **Penanganan Retry & Timeout:** Retry otomatis bawaan SDK dimatikan (`retries: { strategy: "none" }`) agar tidak menunggu backoff hingga belasan menit. `lib/gemini.ts` mencoba maksimal 2× hanya untuk HTTP `408`, `429`, atau `5xx` (bukan timeout/bad output) dalam batas total `budgetMs` sebelum langsung berpindah ke model cadangan.
- **Cache In-Memory:** Hasil `live` disimpan di `Map` (maks 200 entri per hash `task+schema+system+prompt`; serta cache harian `DailyTrendCache` di `/api/trends/live`).
- **Pelindung Injeksi Prompt:** Pada `scoreInput` dan `refinePrompt`, teks input pengguna dibatasi dengan pembatas (`'''` / `"""`) dan ditandai secara eksplisit sebagai DATA untuk dievaluasi, bukan perintah.
- **Transparansi Sumber (`source`):** Setiap respons API menyertakan `source: "live" | "mock" | "fallback"`. UI wajib merender `SourceBanner` (*"Mode contoh"*) apabila sumber bukan `"live"`, dan kredit pengguna **tidak pernah dipotong** saat hasil berasal dari `fallback`.

---

## 6. Mesin Deterministik (Kode Menghitung & Merender)

1. **Color Engine (`lib/color.ts`):**
   - Konversi Hex ↔ OKLCH (`culori`) dan pembentukan 4 harmoni warna (*analogous*, *complementary*, *triadic*, *split-complementary*) sesuai resep 6 mood (`MOOD_RECIPES`).
   - `buildPalette(baseHex, mood)` menghasilkan 5 warna (`primary`, `secondary`, `accent`, `neutralDark`, `neutralLight`).
   - `ensureContrast(fg, bg, min = 4.5)` menggeser lightness (`l` OKLCH) sambil mempertahankan hue & chroma hingga memenuhi ambang WCAG 2.1 AA (`4.5:1`) atau AAA (`7:1`).
2. **Tipografi Kurasi (`lib/fonts.ts`):**
   - 12 Google Fonts (*6 heading, 6 body*) dimuat self-hosted lewat `next/font/google` dengan `preload: false` dan diekspos sebagai CSS variable di `<html>`.
3. **Ekspor PNG (`components/poster/exportPng.ts`):**
   - Memanggil `document.fonts.load()`, `document.fonts.ready`, `img.decode()`, serta `withResolvedInlineFonts` (mengganti sementara nilai CSS `var(--font-...)` menjadi nama font terhitung agar `html-to-image` menyematkan font secara penuh sejak panggilan pertama).
4. **Brand Consistency Score (`lib/score.ts`):**
   - Rumus total: $\text{Score} = \text{round}(0.7 \times \text{DecisionScore} + 0.3 \times \text{RuleScore})$.
   - Komponen Decisions (70%): `tone_match` (35%), `persona_fit` (30%), `has_clear_cta` (20%), `language_style` (15%).
   - Komponen Aturan Kode (30%): `forbidden_words` (50%, penalti −50 per kata terlarang), `length` (25%, berdasar `CAPTION_LENGTH`), `brand_hashtag` (25%).

---

## 7. Data Kurasi Lokal & Penyimpanan Browser

- **`data/trends.json`:** **20 format tren konten** terkurasi (tanggal kurasi `2026-11-30`), masing-masing disertai kategori usaha (`BUSINESS_CATEGORIES`), platform (`PLATFORMS`), contoh eksekusi, dan URL sumber HTTPS terverifikasi (divalidasi Zod lewat `loadTrends()`).
- **`data/moments-id.json`:** **33 momen pemasaran Indonesia** rentang Desember 2026 – Desember 2027 (termasuk penanda `statusTanggal: "pasti" | "perkiraan"` dan URL sumber rujukan, divalidasi lewat `loadMoments()`).
- **`data/fixtures/kopi-senja/*.json`:** 11 berkas fixture lengkap (*concepts, expand, refine, ideas, caption, headlines, script, score, trends-rank, trends-live, wizard*) yang di-import statis (`lib/fixtures.ts`) agar ikut ter-bundle saat deploy tanpa akses disk.
- **State Browser (`lib/store.ts`):** Zustand + `persist` menyimpan data di kunci `localStorage` `"igen-store"` (dengan kompatibilitas baca mundur kunci lama `"rupa-store"`), serta kunci terpisah `"igen-last-ideas"` dan `"igen-last-script"`.

---

## 8. Keamanan Demo Publik (`proxy.ts` & `lib/guard.ts`)

- **Passcode Gate (`/unlock`, `POST /api/unlock`):** Saat `DEMO_PASSCODE` diisi, semua halaman & API (kecuali `/unlock`, `/api/unlock`, dan `/api/health`) mewajibkan cookie `igen-access` (`httpOnly`, `sameSite: "lax"`, `secure` otomatis saat HTTPS via `x-forwarded-proto`, berisi hash SHA-256 dan dicek memakai `timingSafeEqual`).
- **Perlindungan Produksi Otomatis:** Jika `NODE_ENV === "production"` dan `AI_MODE === "live"` aktif sementara `DEMO_PASSCODE` kosong, `decideAccess()` langsung menolak seluruh route `/api/*` (selain `/api/health` dan `/api/unlock`) dengan **HTTP 503** agar kuota API key tidak terbuka.
- **Rate Limiter Per IP (`RateLimiter`):** Pembatas jendela tetap di memori (`40` req/menit default via `RATE_LIMIT_PER_MIN` untuk `/api/*`, dan `10` percobaan / 5 menit untuk `/api/unlock`), membaca header `x-vercel-forwarded-for`, `x-real-ip`, dan `x-forwarded-for`.

---

## 9. Model Bisnis, Simulasi Kredit, & Unit Economics

Diimplementasikan di `lib/credits.ts`, `lib/credits-gate.ts`, dan `app/pricing/page.tsx` (status **Mode Demo / simulasi** tanpa gateway pembayaran):

| Paket | Harga | Kredit / Bln | Batas Brand | Ringkasan PNG | Ekspor Lengkap & PDF | Poster Studio |
| --- | --- | --- | --- | --- | --- | --- |
| **Gratis** | Rp0 | 10 | 1 | Watermark | Terkunci | Watermark |
| **Brand Kit Pro** | Rp79.000 (sekali) | 10 (+top-up) | 1 | Tanpa watermark | Terbuka | Watermark |
| **Starter** | Rp49.000 / bln | 150 | 1 | Tanpa watermark | Terbuka | Tanpa watermark |
| **Pro** | Rp129.000 / bln | 500 | 3 | Tanpa watermark | Terbuka | Tanpa watermark |

- **Top-Up Kredit:** Rp20.000 / 50 kredit (~Rp400/kredit).
- **Biaya Kredit per Aksi (`CREDIT_COST`):** Refine = `1`, Set ide konten (rank + ide) = `1`, Caption + skor = `1`, 3 variasi headline poster = `1`, Naskah video = `2` *(slot `voiceover: 3` disiapkan di konstanta, route TTS tidak diimplementasikan pada MVP)*. Hitung ulang skor dan edit manual = **gratis**.
- **Unit Economics:** Dengan tarif Paid tier `gemini-3.5-flash-lite` ($0.30 input / $2.50 output per 1M token), satu aksi konten (±3K token) memakan biaya < **Rp150**, `gemini-decision-1` memiliki 0 token output, dan rendering poster berbiaya Rp0 — menghasilkan margin kotor tinggi dibanding harga jual ~Rp400 per kredit.

---

## 10. Referensi Struktur Direktori, Rute Halaman, & API

### Halaman Frontend (`app/`)
- `/` — Landing page IGEN (hero, 3 langkah, perbandingan vs AI biasa, harga ringkas)
- `/wizard` — Wizard pembuatan Brand Kit 10 langkah
- `/concepts` — Perbandingan 3 konsep hasil AI
- `/brands` — Workspace daftar seluruh Brand Kit tersimpan
- `/brand/[id]` — Editor Brand Kit 4 tab + preview live + riwayat versi
- `/brand/[id]/guideline` — Dokumen Brand Guideline + menu 7 ekspor
- `/brand/[id]/print` — Tampilan cetak A4 / Simpan sebagai PDF
- `/studio/ideas` — Trend Matcher, Ide Konten, Caption Builder, & Brand Consistency Score
- `/studio/poster` — Poster Studio (3 template, 1080×1080 & 1080×1920, ekspor PNG)
- `/studio/video` — Generator Naskah & Storyboard Video 15–30 detik (.md)
- `/pricing` — Paket, tabel perbandingan, biaya kredit, top-up simulasi
- `/unlock` — Gerbang kode akses demo publik

### API Route Handlers (`app/api/`, seluruh route AI `maxDuration = 60`)
- `GET /api/health` — Status server (`{ ok, mode, passcode }`)
- `POST /api/unlock` — Verifikasi `DEMO_PASSCODE` dan pemasangan cookie sesi
- `POST /api/brand/concepts` — Generate 3 konsep Brand Kit ringan
- `POST /api/brand/expand` — Perluas 1 konsep terpilih menjadi Brand Kit lengkap
- `POST /api/brand/refine` — Perbaiki 1 dari 11 bagian Brand Kit
- `POST /api/trends/rank` — Ranking 20 tren kurasi terhadap brand (Decisions API)
- `POST /api/trends/live` — Pencarian tren terkini (Google Search Grounding + JSON formatter)
- `POST /api/ideas` — Generate 6 ide konten berbasis tren & momen terpilih
- `POST /api/caption` — Generate caption (`mode: "caption"`) atau 3 variasi headline poster (`mode: "headlineVariants"`)
- `POST /api/score` — Hitung Brand Consistency Score 0–100
- `POST /api/script` — Generate naskah video 15–30 detik

---

## 11. Pengujian, Variabel Environment, & Deployment

### Hasil Pengujian Kode (`igen/`)
- **Unit & Route Tests:** `npx vitest run` → **16 file test, 294/294 test lulus** (`color`, `content`, `credits`, `curated`, `export`, `gemini`, `guard`, `poster`, `rank`, `refine`, `s7-routes`, `schemas`, `score`, `store`, `trends-live`, `video`).
- **Pemeriksaan Statis:** `npx tsc --noEmit`, `npm run lint`, dan `npm run build` seluruhnya lulus bersih.
- **Utilitas Cek Model:** `node scripts/check-models.mjs` menguji konektivitas seluruh model pada `.env.local` (1 request per model).

### Variabel Environment (`.env.example`)
`GEMINI_API_KEY`, `MODEL_PRIMARY`, `MODEL_PRIMARY_FALLBACKS`, `MODEL_WORKHORSE`, `MODEL_WORKHORSE_FALLBACKS`, `MODEL_DECISION`, `MODEL_TTS`, `MODEL_GROUNDING`, `AI_MODE` (`mock | live`), `DEMO_PASSCODE`, serta opsional `AI_SINGLE_SHOT=1` dan `RATE_LIMIT_PER_MIN`.

### Ringkasan Deploy ke Vercel
1. Pastikan seluruh file di dalam `igen/` sudah di-commit dan di-push ke GitHub (Root Directory `./` jika repo berakar di `igen/`, atau `igen` jika repo berakar di parent).
2. Di Vercel, pilih **Node.js 24.x** dan atur Environment Variables (untuk `AI_MODE=live`, **wajib** mengisi `GEMINI_API_KEY`, `DEMO_PASSCODE`, dan seluruh `MODEL_*`; untuk `AI_MODE=mock`, cukup `AI_MODE=mock`).
3. Verifikasi `https://<domain>.vercel.app/api/health`.

---

## 12. Batasan MVP & Roadmap Pengembangan

- **Batasan Saat Ini:** Data Brand Kit, kredit, dan riwayat versi hanya tersimpan di `localStorage` browser; sistem pembayaran & login pengguna merupakan simulasi Mode Demo; pembatas laju IP (`RateLimiter`) dan cache AI berada di memori per instance serverless; dataset tren bersifat kurasi bertanggal (kecuali jalur stretch `/api/trends/live`); tidak ada generator video/audio TTS aktif.
- **Roadmap Pasca-MVP:** Pembayaran **QRIS** (Midtrans/Xendit) + akun/database cloud, *scraping* tren berkala, integrasi penjadwalan API Instagram, kalender konten 30 hari paket Pro, generasi foto produk AI pada paket berbayar, ekspor langsung ke Canva, opsi *self-host* untuk agensi, serta penggunaan Gemini Paid tier penuh guna memenuhi kepatuhan **UU PDP**.
