# ✨ IGEN — Brand Kit Generator & Content Studio untuk UMKM

> **"Gemini adalah mesinnya, IGEN adalah mobilnya: struktur, ingatan brand, dan hasil yang selalu senada."**

![Next.js](https://img.shields.io/badge/Next.js-16.4.6-000000?style=flat-square&logo=nextdotjs)
![React](https://img.shields.io/badge/React-19.3.0-149ECA?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=flat-square&logo=tailwindcss)
![Gemini API](https://img.shields.io/badge/Google_GenAI-Interactions_%26_Decisions_API-4285F4?style=flat-square&logo=google)
![Vitest](https://img.shields.io/badge/Tests-294_Passed-16A34A?style=flat-square&logo=vitest)
![Deploy](https://img.shields.io/badge/Deploy-Vercel_Ready-000000?style=flat-square&logo=vercel)

**IGEN** *(nama kerja proyek: `rupa`)* adalah aplikasi web untuk membantu **UMKM Indonesia** membangun identitas brand yang utuh sekaligus memproduksi konten pemasaran yang konsisten—tanpa perlu keahlian desain grafis maupun keahlian menulis *prompt* AI.

Dibangun dengan prinsip **"AI menyarankan isi, kode menghitung & merender hasil"**, IGEN menjaga warna, tipografi, gaya bahasa, dan logo tetap 100% seragam di setiap aset yang dihasilkan.

---

## 🎯 Kenapa IGEN, Bukan ChatGPT/Gemini Biasa?

| Aspek | ChatGPT / Gemini Biasa | ✨ IGEN |
| --- | --- | --- |
| **Cara Pakai** | Kotak kosong; pengguna harus mahir merancang *prompt* | **Wizard 10 langkah** berbahasa awam + **3 konsep brand** siap pilih |
| **Memori Brand** | Hilang di setiap sesi chat baru | **Brand Kit tersimpan** & otomatis disuntikkan ke setiap pembuatan konten |
| **Konsistensi Visual** | Warna/font berubah-ubah, teks gambar rentan *typo* | **Poster dirender kode React → PNG**: HEX, font, dan logo presisi |
| **Kualitas Warna** | AI sekadar menebak kode warna | **Palet 5 peran dihitung algoritma (`culori`)** + cek kontras **WCAG** |
| **Kontrol Pengguna** | Harus menulis ulang *prompt* dari awal | **Editor Visual 4 tab** (gratis tanpa API) + **Perbaiki dengan AI** per bagian |
| **Konteks Lokal** | Referensi umum/global | **20 tren terkurasi**, **33 momen kalender Indonesia**, & cek tren live |
| **Kontrol Kualitas** | Tidak ada ukuran objektif | **Brand Consistency Score (0–100)** gabungan Gemini Decisions API + aturan kode |
| **Hasil Akhir** | Sekadar teks saran | Aset siap pakai: **PNG Feed/Story, PDF Guideline, Prompt Pack, Naskah Video** |

---

## 🧭 Alur Kerja Produk

```mermaid
flowchart LR
    W["1. Wizard 10 Langkah<br/>(/wizard)"] --> C["2. Pilih 1 dari 3 Konsep<br/>(/concepts)"]
    C --> E["3. Editor Brand Kit & Versi<br/>(/brand/[id])"]
    E --> G["4. Guideline & 7 Format Ekspor<br/>(/brand/[id]/guideline)"]
    E --> S1["Ide, Caption & Skor<br/>(/studio/ideas)"]
    E --> S2["Poster Studio PNG<br/>(/studio/poster)"]
    E --> S3["Naskah Video 15-30 dtk<br/>(/studio/video)"]
```

---

## ✨ Fitur Utama

### 1. 🎨 Brand Kit Studio
- **Wizard Bahasa Awam (`/wizard`)**: 10 langkah terstruktur (nama usaha, produk & kisaran harga, target audiens, 3 sifat kepribadian, mood visual, warna/ekstraksi warna logo otomatis di browser via `colorthief`, inspirasi/pesaing, gaya bahasa, platform utama, dan pembeda produk).
- **3 Konsep Brand Sekaligus (`/concepts`)**: 1 panggilan model utama menghasilkan 3 arah brand yang kontras, lalu diperluas menjadi Brand Kit lengkap (strategi, persona, *tone of voice*, palet warna, tipografi, aturan visual, dan *hashtag*).
- **Workspace Brand Kit Hub (`/brands`)**: Kelola banyak Brand Kit di browser (`localStorage`), pindah brand aktif, impor cadangan `.json`, atau 1-klik **"Coba contoh Kopi Senja"** lewat Mode Demo.
- **Editor Visual & Riwayat Versi (`/brand/[id]`)**:
  - Edit manual tanpa batas dan gratis di 4 tab: **Strategi**, **Verbal**, **Visual**, dan **Aturan**.
  - **Color Engine (`lib/color.ts`)**: Menghasilkan 5 peran warna (`primary`, `secondary`, `accent`, `neutralDark`, `neutralLight`) beserta indikator kontras WCAG *live*.
  - **12 Google Fonts Terkurasi (`lib/fonts.ts`)**: Self-hosted lewat `next/font/google` (`Fraunces`, `DM Sans`, `Baloo 2`, `Playfair Display`, `Lora`, `Bebas Neue`, `Nunito`, `Inter`, `Poppins`, `Lato`, `Work Sans`, `Montserrat`).
  - **Perbaiki dengan AI**: Regenerasi satu bagian spesifik (misalnya hanya *tagline* atau hanya *persona*) tanpa mengubah bagian lain.
  - **Snapshot Versi**: Simpan dan pulihkan versi Brand Kit kapan saja.

### 2. 📦 Brand Guideline & 7 Format Ekspor
Tersedia di `/brand/[id]/guideline` dan `/brand/[id]/print`:
- **Ringkasan 1 Halaman (`.png`)** — siap dibagikan ke WhatsApp/Instagram.
- **PDF Brand Guideline** — halaman siap cetak via `@media print`.
- **AI Prompt Pack (`.md`)** — instruksi brand siap tempel ke ChatGPT Custom GPT, Gemini Gem, atau Claude Project.
- **Data Brand Kit (`.json`)** — cadangan portabel yang bisa diimpor ulang (mendukung skema `"igen"` maupun legacy `"rupa"`).
- **CSS Variables (`.css`)** — token siap pakai untuk website atau toko online.
- **Tailwind v4 Tokens (`.css`)** — blok `@theme` untuk proyek Tailwind CSS.
- **Daftar untuk Canva (`.txt`)** — daftar kode HEX dan nama font untuk Canva Brand Kit.

### 3. 🚀 Content Studio (On-Brand)
- **Ide Konten, Caption & Skor Konsistensi (`/studio/ideas`)**:
  - **Trend Matcher**: Mencocokkan **20 tren konten terkurasi** (`data/trends.json`) terhadap brand menggunakan Gemini Decisions API, atau mencari tren terkini via Google Search Grounding (`/api/trends/live`), dipadukan dengan **33 kalender momen Indonesia** (`data/moments-id.json`, Desember 2026–Desember 2027).
  - **Caption Builder**: Menghasilkan caption lengkap + CTA + hashtag yang disesuaikan dengan batas panjang platform (`Instagram`, `TikTok`, `Shopee`, `WhatsApp Story`).
  - **Brand Consistency Score (0–100)**: Skor transparan dari **70% Gemini Decisions API** (*tone match*, *persona fit*, kejelasan CTA, gaya bahasa) + **30% aturan kode deterministik** (cek kata terlarang, panjang caption, keberadaan hashtag brand).
- **Poster Studio (`/studio/poster`)**:
  - 3 template desain (`Promo`, `Kutipan`, `Produk`) dirender langsung oleh kode React ke PNG **1080×1080 (Feed)** atau **1080×1920 (Story)** menggunakan `html-to-image`.
  - Teks *auto-fit* agar tidak terpotong, bisa disunting langsung di atas kanvas (*inline editing*), mendukung upload foto produk & logo, plus salin *prompt* gambar AI.
- **Naskah Video (`/studio/video`)**:
  - Storyboard video vertikal **15–30 detik** siap rekam dengan HP: *hook* 0–3 detik pertama, daftar adegan lengkap dengan teks layar & *voice over*, saran jenis/suasana audio bebas hak cipta, pengecekan aturan brand otomatis, dan ekspor ke Markdown (`.md`).

### 4. 💳 Simulasi Paket, Kredit & Keamanan Demo
- **Halaman Harga & Kredit (`/pricing`)**: Simulasi paket (`Gratis`, `Brand Kit Pro`, `Starter`, `Pro`), *top-up* kredit AI, dan penanda watermark poster/ringkasan per paket.
- **Passcode Gate & Rate Limiter (`proxy.ts`)**: Melindungi kuota Gemini API saat aplikasi di-deploy ke publik lewat halaman `/unlock`, cookie `httpOnly` ber-hash SHA-256, pembatas laju per IP, serta penguncian otomatis (`503`) bila mode `live` diaktifkan di production tanpa `DEMO_PASSCODE`.

---

## 🏗️ Arsitektur & Model Routing

```mermaid
flowchart TB
    Client["Browser Client<br/>(Next.js + Zustand localStorage + Color Engine + html-to-image)"]
    Proxy["proxy.ts & lib/guard.ts<br/>(Passcode Gate + Cookie SHA-256 + IP Rate Limiter)"]
    Routes["Next.js App Router API Routes<br/>(maxDuration = 60, Validasi Zod)"]
    Gemini["lib/gemini.ts (server-only)<br/>Interactions API · Decisions API · Google Search Grounding"]
    Fallback["Cache In-Memory + Retry Terbatas + Fixture Kopi Senja"]

    Client --> Proxy --> Routes --> Gemini
    Gemini -. "AI_MODE=mock / Kuota habis / Timeout" .-> Fallback
```

| Tugas AI | Endpoint | API Gemini | Rantai Model (dari Env) |
| --- | --- | --- | --- |
| **3 Konsep Brand** | `POST /api/brand/concepts` | Interactions API | `MODEL_PRIMARY` → `MODEL_PRIMARY_FALLBACKS` → Fixture |
| **Expand, Refine, Ide, Caption, Headline, Naskah** | `/api/brand/expand`, `/api/brand/refine`, `/api/ideas`, `/api/caption`, `/api/script` | Interactions API | `MODEL_WORKHORSE` → `MODEL_WORKHORSE_FALLBACKS` → Fixture |
| **Skor Konsistensi & Ranking Tren** | `POST /api/score`, `POST /api/trends/rank` | Decisions API (`v1beta`) | `MODEL_DECISION` → Skor/Peringkat Deterministik |
| **Cek Tren Terkini** | `POST /api/trends/live` | Interactions + `google_search` → JSON | `MODEL_GROUNDING` → `MODEL_WORKHORSE` → Data Kurasi |
| **Cek Kesehatan & Akses Demo** | `GET /api/health`, `POST /api/unlock` | — | Status mode/passcode & verifikasi cookie akses |

---

## 🛠️ Tech Stack

- **Framework:** Next.js `16.4.6` (App Router, Turbopack, Cache Components, Partial Prefetching)
- **Bahasa & UI:** React `19.3.0`, TypeScript `5`, Tailwind CSS `4.3.3`, shadcn (`@base-ui/react`), `lucide-react`, `motion`
- **AI & Validasi:** `@google/genai` `3.6.1` (Interactions API & Decisions API), `zod` `4.6.7`, `server-only`
- **State & Utilitas Brand:** `zustand` `5.1.0` (`localStorage` persist), `culori` (OKLCH/WCAG), `colorthief` (ekstrak warna logo), `html-to-image` (render PNG)
- **Pengujian:** Vitest `5.1.2` (294 unit & route tests pada 16 file test)
- **Runtime:** Node.js `24.x`

---

## ⚡ Menjalankan Secara Lokal

### Prasyarat
- **Node.js `24.x`** dan `npm`

### 1. Instalasi & Konfigurasi Environment
Masuk ke direktori aplikasi `igen/`:

```bash
cd igen
npm install
cp .env.example .env.local
```

> Di Windows PowerShell, gunakan `Copy-Item .env.example .env.local`.

### 2. Pilih Mode Berjalan

- **Mode Mock (Default — tanpa API key, cocok untuk eksplorasi & demo offline):**
  Biarkan `AI_MODE=mock` di `.env.local`. Semua endpoint AI menyajikan contoh *fixture* **Kopi Senja** secara instan tanpa memanggil Gemini API.

- **Mode Live (Gemini API asli):**
  Isi `GEMINI_API_KEY` dari Google AI Studio dan ubah `AI_MODE=live` di `.env.local`:

```env
GEMINI_API_KEY=your_gemini_api_key
MODEL_PRIMARY=gemini-4-hydrogen
MODEL_PRIMARY_FALLBACKS=gemini-3.8-flash,gemini-3.6-flash
MODEL_WORKHORSE=gemini-3.5-flash-lite
MODEL_WORKHORSE_FALLBACKS=gemini-3.1-flash-lite
MODEL_DECISION=gemini-decision-1
MODEL_GROUNDING=gemini-2.5-flash-lite
AI_MODE=live
DEMO_PASSCODE=kode-rahasia-opsional
```

Opsional, uji akses semua model di `.env.local` (menggunakan 1 request kecil per model):

```bash
node scripts/check-models.mjs
```

### 3. Jalankan Server & Pengujian

```bash
# Development server
npm run dev

# Jalankan seluruh unit & API route tests (Vitest)
npx vitest run

# Cek lint & build produksi
npm run lint
npm run build
```

Buka [http://localhost:3000](http://localhost:3000) di browser. Cek status server di `GET /api/health`.

---

## ▲ Panduan Singkat Deploy ke Vercel

1. **Pastikan seluruh perubahan sudah di-commit** dan di-push ke repository GitHub (disarankan menjadikan isi folder `igen/` sebagai root repository GitHub; jika folder induk yang di-push, atur **Root Directory** di Vercel ke `igen`).
2. **Import repository di [Vercel](https://vercel.com/new)** (Framework Preset: **Next.js**, Node.js Version: **24.x**).
3. **Atur Environment Variables di Vercel Project Settings:**
   - **Untuk Demo Mode Mock (paling aman tanpa kuota API):**
     ```env
     AI_MODE=mock
     ```
     *(Opsional: tambahkan `DEMO_PASSCODE` jika ingin halaman web tetap dikunci passcode).*
   - **Untuk Mode Live (memakai Gemini API asli):**
     **Wajib** mengisi seluruh variabel berikut di Vercel (jangan hanya `GEMINI_API_KEY` + `AI_MODE`):
     ```env
     GEMINI_API_KEY=...
     AI_MODE=live
     DEMO_PASSCODE=passcode-demo-anda
     MODEL_PRIMARY=gemini-4-hydrogen
     MODEL_PRIMARY_FALLBACKS=gemini-3.8-flash,gemini-3.6-flash
     MODEL_WORKHORSE=gemini-3.5-flash-lite
     MODEL_WORKHORSE_FALLBACKS=gemini-3.1-flash-lite
     MODEL_DECISION=gemini-decision-1
     MODEL_GROUNDING=gemini-2.5-flash-lite
     ```
     > ⚠️ **Penting:** Jika `AI_MODE=live` aktif di lingkungan produksi (`NODE_ENV=production`) tanpa `DEMO_PASSCODE`, `proxy.ts` otomatis menolak seluruh endpoint `/api/*` (selain `/api/health` dan `/api/unlock`) dengan **HTTP 503** demi melindungi kuota API key Anda.
4. **Deploy** dan verifikasi endpoint `https://<domain-anda>.vercel.app/api/health`.

---

## 📁 Struktur Proyek

```text
igen/
├── app/
│   ├── api/                  # Route Handlers (/health, /unlock, /brand/*, /trends/*, /ideas, /caption, /score, /script)
│   ├── brand/[id]/           # Editor Brand Kit, Guideline, & halaman Print PDF
│   ├── brands/               # Wadah daftar Brand Kit tersimpan
│   ├── concepts/             # Halaman pilihan 3 konsep brand
│   ├── pricing/              # Simulasi paket, top-up kredit, & daftar biaya aksi
│   ├── studio/               # Content Studio (/ideas, /poster, /video)
│   ├── unlock/               # Halaman input passcode demo publik
│   ├── wizard/               # Wizard 10 langkah pembuatan Brand Kit
│   └── page.tsx              # Landing page IGEN
├── components/               # Komponen UI (auth, billing, brand, poster, studio, wizard)
├── data/
│   ├── fixtures/kopi-senja/  # Data fixture lengkap untuk mode mock & fallback
│   ├── moments-id.json       # 33 kalender momen pemasaran Indonesia (Des 2026–Des 2027)
│   └── trends.json           # 20 format tren konten terkurasi beserta sumber terverifikasi
├── docs/                     # Rencana implementasi & arsitektur (IMPLEMENTATION_PLAN.md)
├── lib/                      # Logika bisnis murni, klien Gemini, Color Engine, guard, Zod schemas, store
├── public/demo/              # Aset contoh gambar produk
├── scripts/                  # Utilitas CLI cek kuota & model (check-models.mjs)
├── proxy.ts                  # Penjaga passcode demo & rate limiter per IP (Next.js 16)
├── .env.example              # Template environment variables
└── next.config.ts            # Konfigurasi Next.js (Cache Components & Partial Prefetching)
```

---

## 📝 Catatan & Batasan MVP

- **Penyimpanan Lokal Browser:** Brand Kit, riwayat versi, sesi login *Mode Demo*, dan saldo kredit disimpan di `localStorage` browser (`igen-store`). Tidak ada database atau akun pengguna di server.
- **Pembayaran Simulasi:** Fitur langganan dan isi ulang kredit di `/pricing` hanya berupa simulasi demo tanpa *payment gateway*.
- **Rate Limit & Cache Per-Instance:** Pembatas laju IP di `proxy.ts` dan cache respons AI di `lib/gemini.ts` tersimpan di memori instance server; pada arsitektur serverless/Fluid Compute Vercel, nilainya berlaku per instance aktif.
- **Pengembangan Lanjutan:** Proyek kuliah *Pemasaran dan Pelanggan berbasis AI — UGM Semester 5*.
