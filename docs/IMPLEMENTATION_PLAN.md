# IMPLEMENTATION PLAN — RUPA (nama kerja)
### Brand Kit Generator + Content Studio On-Brand untuk UMKM
**Mata Kuliah:** Pemasaran dan Pelanggan berbasis AI — UGM, Semester 5
**Waktu pengerjaan:** 2 hari · **Versi plan:** v3 (29 Nov 2026)
**Stack:** Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui + Gemini API free tier (Interactions API + Decisions API)

> "RUPA" hanya nama kerja (bahasa Indonesia: *bentuk / wujud*). Silakan ganti.
>
> **Keputusan final:**
> 1. Tidak wajib ada model ML yang dilatih sendiri. Semua AI memakai **Gemini API gratis**.
> 2. Memakai **web modern** (Next.js), bukan Streamlit.
> 3. Proyek lama disimpan di arsip dan **tidak dipakai sama sekali**. Proyek ini dibangun dari nol.
> 4. **Setiap fase dikerjakan di sesi AI yang berbeda** (lihat Bagian 7 & 8) supaya konteks tidak berat.

---

## Daftar Isi
- **Bagian 0–5: Produk & Bisnis** (untuk dibaca kamu dan dosen. Sesi coding *tidak perlu* membaca ini kecuali disebut.)
- **Bagian 6: Arsitektur Teknis** (wajib dibaca setiap sesi coding)
- **Bagian 7: Protokol Kerja Per-Sesi**
- **Bagian 8: Brief Sesi S0–S12**
- **Bagian 9–11: Cut List, Q&A, Checklist**

---

## 0. Ringkasan dalam 30 detik

UMKM tidak punya **identitas brand yang konsisten**, sehingga setiap posting terlihat beda, sulit dikenali, dan kurang profesional. Mereka *bisa* pakai ChatGPT/Gemini, tapi:
1. tidak tahu harus bertanya apa (tidak paham istilah desain/branding),
2. AI biasa **lupa** brand mereka di setiap chat baru, sehingga hasilnya berubah-ubah,
3. hasil AI biasa berupa **teks saran**, bukan aset siap pakai (warna melenceng, teks di gambar typo).

**RUPA** = dua produk dalam satu web:
1. **Brand Kit Studio.** Wizard pertanyaan sederhana menghasilkan **3 konsep brand**. User memilih satu, lalu **mengedit semuanya** di editor visual. Hasil akhirnya Brand Kit lengkap (strategi, tone of voice, palet warna lolos cek kontras, font, aturan) yang **bisa diekspor** ke mana saja, termasuk ke AI lain.
2. **Content Studio.** Ide konten, caption, poster, dan naskah video yang **dipaksa mengikuti Brand Kit**. Poster dirender oleh kode dengan warna, font, dan logo yang *persis sama* di setiap output. Setiap caption diberi **Brand Consistency Score**.

**Positioning satu kalimat:**
> *"Kami tidak bersaing di kecerdasan model. Gemini adalah mesinnya, RUPA adalah mobilnya. Nilai kami ada di **struktur, memori brand, konsistensi output, dan workflow** yang membuat UMKM tanpa skill desain atau prompting punya konten yang seragam dan profesional."*

> Istilah: di UI dan presentasi pakai **"Brand Kit / Brand Guideline"**, bukan "design system" (di UI/UX, *design system* berarti library komponen).

---

## 1. Brand Kit: alur, edit, ekspor

### 1.1 Bukan "jawab pertanyaan lalu jadi". Ada 4 tahap

```
 ① WIZARD            ② 3 KONSEP              ③ EDITOR                  ④ BRAND KIT FINAL
 10 pertanyaan   →   AI menyajikan 3     →   Semua bisa diedit     →   Dipakai Content Studio
 bahasa awam         arah brand berbeda      + "Perbaiki dengan AI"     + bisa diekspor
 (+ opsional:        (seperti desainer       per bagian                 + versi tersimpan
  upload logo)        presentasi moodboard)
```

- **① Wizard.** Pertanyaan bahasa sehari-hari dengan pilihan bergambar (4.1). **Opsional:** upload logo yang sudah ada, lalu warna dominannya diekstrak otomatis di browser.
- **② 3 Konsep.** AI menyajikan **3 arah berbeda** (misal "Hangat Rumahan", "Modern Minimalis", "Berani & Muda"), masing-masing dengan preview palet, font, mini poster, dan contoh caption. User memilih satu. **3 konsep dibuat dalam 1 panggilan API.**
- **③ Editor.**
  - **Edit manual (gratis, tanpa API):** warna (cek kontras WCAG *live*), font dari daftar kurasi, teks tagline/tone/persona/do-don't, dan hashtag.
  - **"Perbaiki dengan AI" per bagian (1 kredit):** misal "tagline lebih lucu", "palet lebih mewah". Hanya bagian itu yang di-generate ulang.
  - **Preview langsung** di contoh poster & caption.
- **④ Final.** Disimpan dengan **versi** (v1, v2, …).

### 1.2 Ekspor: ya, sengaja dibuat portabel

| Format ekspor | Untuk apa | Paket |
|---|---|---|
| **Ringkasan 1 halaman (PNG)** | Dibagikan ke WA/IG, diberi watermark "Dibuat dengan RUPA" sehingga jadi promosi gratis | Gratis |
| **PDF Brand Guideline** | Percetakan, desainer freelance, karyawan | Berbayar |
| **AI Prompt Pack (.md)** | Ditempel ke ChatGPT Custom GPT / Gemini Gem / Claude Project | Berbayar |
| **JSON** | Format standar; bisa diimpor ulang ke RUPA (impor selalu gratis) | Berbayar |
| **CSS variables / Tailwind tokens** | Developer website/toko online UMKM | Berbayar |
| **Daftar untuk Canva** | HEX + nama font untuk Canva Brand Kit | Berbayar |

**"Kalau bisa diekspor ke ChatGPT, kenapa orang tetap pakai RUPA?"**
1. **Brand Kit = produk sekali beli**, sengaja portabel: membangun kepercayaan + menyebarkan nama kita.
2. **Content Studio = produk berulang.** ChatGPT yang sudah diberi Prompt Pack *tetap* tidak bisa merender poster dengan HEX/font/logo persis, tidak punya template, skor konsistensi, atau kalender momen Indonesia.
3. **Buktikan di demo:** tempel Prompt Pack ke ChatGPT, minta 3 poster, lalu tunjukkan warna/font tetap *drift* dan teksnya typo. Bandingkan dengan 3 poster RUPA yang seragam.

---

## 2. "Apa bedanya dengan AI biasa?"

| Aspek | ChatGPT / Gemini / Claude biasa | RUPA |
|---|---|---|
| Cara pakai | Kotak kosong, harus pintar menulis prompt | Wizard bahasa awam + 3 konsep untuk dipilih |
| Memori brand | Hilang tiap chat baru | Brand Kit tersimpan dan **otomatis disuntikkan** ke setiap generate |
| Konsistensi visual | Warna/font berubah tiap generate, teks typo | Poster **dirender kode**: HEX, font, dan logo 100% sama |
| Kualitas warna | AI "mengira-ngira" | Palet dihitung algoritma + **cek kontras WCAG** |
| Output | Teks saran | Aset siap pakai: PNG feed/story, PDF guideline, caption, naskah video |
| Kontrol user | Tulis prompt ulang | Editor visual + "Perbaiki dengan AI" per bagian |
| Konteks lokal | Generik | Kalender momen Indonesia + tren terkurasi yang di-ranking otomatis untuk brand |
| Kontrol kualitas | Tidak ada | **Brand Consistency Score** berbasis probabilitas terkalibrasi (Gemini Decisions API) |

**Tiga prinsip teknis:**
1. **AI memilih dari opsi terkurasi** (font, mood, gaya foto), sehingga output selalu bisa dirender.
2. **Kode yang menghitung, AI yang menyarankan** (harmoni warna, kontras, bobot skor).
3. **Kode yang merender, bukan image generator.** Model gambar memang tidak tersedia di free tier (6.2), dan rendering kode menjamin konsistensi.

---

## 3. "Emang UMKM mau pakai?" → Bukti, bukan fitur

**Tugas Hari 1 (paralel dengan coding, ±1 jam):** sebar Google Form 5 pertanyaan ke **5–10 UMKM nyata**:
1. Apakah usaha Anda punya warna, font, atau logo tetap untuk konten? (Ya / Tidak / Logo saja)
2. Siapa yang membuat konten sosmed Anda, dan berapa lama per posting?
3. Apa kesulitan terbesar membuat konten? (pilihan ganda + lainnya)
4. Pernah pakai ChatGPT/Gemini/Canva untuk konten? Apa kendalanya?
5. Berapa harga wajar untuk (a) identitas brand sekali jadi, dan (b) konten seragam setiap bulan?

Hasilnya masuk slide "Validasi Pasar". **Harga di Bagian 5 adalah hipotesis yang diuji survei ini.**

---

## 4. Keputusan desain produk

### 4.1 Pertanyaan wizard
| # | Pertanyaan ke user | Input | Dipakai untuk |
|---|---|---|---|
| 1 | Nama usaha & produk utama | teks | semua |
| 2 | Jual apa, kisaran harga berapa | teks + pilihan (murah / menengah / premium) | positioning |
| 3 | Siapa pembeli utamamu? | chip: usia, gender, kota/desa, mahasiswa/ibu RT/pekerja | persona |
| 4 | Kalau brand-mu seorang manusia, dia seperti apa? | pilih 3 dari 12 kartu sifat | tone of voice |
| 5 | Pilih suasana yang paling "kamu" | 6 kartu mood bergambar | arah palet/font/foto |
| 6 | Sudah punya logo / warna favorit? | upload logo (warna diekstrak) / color picker / lewati | base color |
| 7 | Brand yang kamu suka gayanya / pesaingmu | teks (opsional) | diferensiasi |
| 8 | Bahasa di sosmed | formal / santai / gaul / campur bahasa daerah | tone of voice |
| 9 | Platform utama | IG / TikTok / Shopee / WA Story | format konten |
| 10 | Apa yang membuat produkmu beda? | teks singkat | value proposition |

**6 mood:** Hangat & Rumahan · Minimalis Bersih · Ceria & Colorful · Elegan & Mewah · Natural & Organik · Bold & Streetwear.

**Isi Brand Kit:**
- **Strategi:** positioning, value proposition, 1–2 persona, archetype
- **Verbal:** tone (3 kata sifat + penjelasan), 3 tagline, kata boleh/dilarang, hashtag, contoh do/don't
- **Visual:** palet 5 warna + peran, font heading/body, gaya foto, elemen grafis
- **Aturan:** do/don't visual

### 4.2 Data sosmed klien & privasi
- **MVP:** tidak ada koneksi akun (OAuth Meta/TikTok butuh review, tidak mungkin dalam 2 hari).
- **Model distribusi: SaaS (web app).** Self-host untuk agensi masuk roadmap.
- **Privasi (sudah dicek di halaman Pricing Gemini API, 29 Nov 2026):** di **Free tier**, *"Content used to improve our products"*. Di **Paid tier**, konten **tidak** dipakai. Jadi:
  - **Demo** memakai free tier. **Jangan memasukkan data sensitif/data pribadi pelanggan nyata.**
  - **Produksi** wajib memakai **Paid tier**; biayanya sudah tercakup di harga langganan.
  - Brand Kit di MVP disimpan **di browser user (localStorage)**, tidak di server kita.
  - Kebijakan produksi mengikuti prinsip **UU No. 27/2022 tentang Pelindungan Data Pribadi**.

### 4.3 Konten yang di-generate
| Jenis | Output MVP | Cara |
|---|---|---|
| **Ide konten** | 5–10 ide: hook 3 detik, angle, format, tren/momen | Gemini Flash-Lite + Brand Kit + **tren yang di-ranking Decisions API** + kalender momen |
| **Caption** | Caption + CTA + hashtag | Gemini Flash-Lite |
| **Brand Consistency Score** | Skor 0–100 + rincian + tingkat keyakinan | **Gemini Decisions API** (rubrik) + aturan kode |
| **Poster** | PNG 1080×1080 & 1080×1920, 3 template | **Komponen React → PNG** (jalur utama, tanpa model gambar) |
| **Naskah video** | Naskah + storyboard per scene | Gemini Flash-Lite. **Tidak generate video** (model video tidak gratis) |
| **Prompt gambar** | Prompt siap-tempel ke Gemini app / Meta AI | Gemini Flash-Lite |
| *Bonus:* voice over | Audio contoh VO | Gemini 3.8 Flash(-Lite) TTS (10 request/hari) |

### 4.4 Tren tanpa scraping
- `data/trends.json`: 20–30 tren format konten, dengan **tanggal kurasi + sumber yang bisa dicek**.
- `data/moments-id.json`: kalender momen marketing Indonesia.
- **Trend Matcher:** Decisions API memberi skor relevansi setiap tren terhadap Brand Kit dalam **1 panggilan**, lalu 5 teratas dimasukkan ke prompt ide konten.
- **"Cek tren minggu ini" (stretch, belum pasti):** Google Search grounding **tidak tersedia gratis untuk Gemini 3 ke atas**. Satu-satunya jalan gratis adalah `gemini-2.5-flash-lite`, yang aksesnya mungkin terbatas untuk project baru. Uji di S0; jika gagal, fitur ini dihapus.
- Ke dosen: *"MVP memakai dataset kurasi + ranking AI; scraping otomatis ada di roadmap."* **Jangan klaim "real-time".**

---

## 5. Monetisasi

### 5.1 Prinsip
- **Edit manual selalu gratis**; **kredit hanya untuk panggilan AI.**
- **Dua produk:** Brand Kit = **sekali bayar**; Content Studio = **berulang** (kredit/langganan).
- **Kredit prabayar** (UMKM terbiasa top-up; pemakaian musiman).
- **B2B2C:** instansi pembina UMKM membeli lisensi massal.

### 5.2 Paket (HIPOTESIS, diuji survei)
| Fitur | **Gratis** | **Brand Kit Pro** (sekali) | **Starter** | **Pro** |
|---|---|---|---|---|
| Harga | Rp0 | **Rp79.000** | **Rp49.000/bln** | **Rp129.000/bln** |
| Buat Brand Kit (3 konsep) | 1 brand | 1 brand | 1 brand | 3 brand |
| Edit manual | ✅ tanpa batas | ✅ | ✅ | ✅ |
| Ringkasan PNG | ✅ watermark | ✅ tanpa watermark | ✅ | ✅ |
| Ekspor PDF, Prompt Pack, JSON, CSS/Tailwind, Canva | ❌ | ✅ | ✅ | ✅ |
| Kredit AI per bulan | 10 | 10 (+top-up) | 150 | 500 |
| Poster tanpa watermark | ❌ | ❌ | ✅ | ✅ |
| Kalender konten 30 hari | ❌ | ❌ | ❌ | ✅ |

**Top-up:** Rp20.000 / 50 kredit. **Mitra B2B2C:** misal Rp15.000/UMKM/bulan (Dinas Koperasi & UMKM, bank penyalur KUR, inkubator, marketplace, komunitas).

**Biaya kredit:** Perbaiki dengan AI = 1 · Set ide konten = 1 · Caption + skor = 1 · 3 variasi teks poster = 1 (render gratis) · Naskah video = 2 · Voice over = 3.

### 5.3 Pembayaran
- **Demo:** halaman harga + **checkout simulasi** (label "Mode Demo").
- **Roadmap:** **QRIS** via Midtrans/Xendit.

### 5.4 Unit economics (data harga Paid tier dari docs, 29 Nov 2026)
- Teks: `gemini-3.5-flash-lite` **$0.30 input / $2.50 output per 1 juta token**. Satu panggilan ide/caption (±3K token) ≈ **< Rp150**.
- Skor: `gemini-decision-1` **0 token output**, hanya input yang ditagih, sehingga sangat murah.
- Poster dirender kode: **±Rp0**, dibandingkan image generation yang mahal per gambar.
- Kesimpulan untuk slide: **1 kredit ≈ Rp400 harga jual vs. biaya < Rp150, margin tinggi.**

---

## 6. Arsitektur Teknis (WAJIB DIBACA SETIAP SESI CODING)

### 6.1 Stack
| Lapisan | Pilihan | Catatan |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript**, `npx create-next-app@latest` | Node v24.11.1 & npm 11.6.2 sudah terpasang; **pakai npm** |
| UI | **Tailwind CSS + shadcn/ui + lucide-react**, animasi ringan `motion` | |
| AI SDK | **`@google/genai@latest`** (wajib ≥ 3.2 untuk Decisions API) | **Jangan** pakai `@google/generative-ai` (deprecated) |
| AI API | **Interactions API** (`client.interactions.create`) untuk teks/JSON; **Decisions API** (`client.decisions.create`) untuk skor | `generateContent` sudah **legacy** sejak Juni 2026 |
| Schema | **Zod** → JSON Schema (`z.toJSONSchema`) → `response_format.schema` → validasi ulang Zod | |
| State | **Zustand + persist (localStorage)** + impor/ekspor JSON | Tanpa DB/auth |
| Warna | **culori** + fungsi WCAG sendiri; **colorthief** untuk ekstrak warna logo | |
| Font | 12 Google Fonts via **`next/font/google`** (self-hosted) | |
| Poster → PNG | **`html-to-image`** (`toPng`); cadangan **`next/og` (Satori)** | Diuji di S1 |
| PDF | Halaman print + `@media print` → "Save as PDF" | |
| Test | **vitest** untuk lib murni | |
| Deploy | **Vercel** Hobby, `export const maxDuration = 60` di route AI | |

**Pola panggilan Gemini (dari docs resmi):**
```ts
// Teks terstruktur — Interactions API
const interaction = await ai.interactions.create({
  model: process.env.MODEL_WORKHORSE!,
  input: prompt,
  response_format: { type: "text", mime_type: "application/json", schema: jsonSchema },
});
const data = Schema.parse(JSON.parse(interaction.output_text));

// Skor terkalibrasi — Decisions API (butuh apiVersion v1beta)
const ai2 = new GoogleGenAI({ apiVersion: "v1beta" });
const r = await ai2.decisions.create({
  model: "gemini-decision-1",
  input: captionDanBrandKitSebagaiTeks,
  questions: { tone_match: { type: "score", instructions: "...", criteria: ["...", "...", "..."] } },
});
```
> Sebelum menulis kode Gemini, sesi coding **wajib membaca docs resmi versi markdown** (tambahkan `.md` di URL):
> `https://aistudio.google.com/docs/interactions-overview.md` · `.../structured-output.md` · `.../decisions-api.md` · `.../speech-generation.md` · indeks lengkap: `https://aistudio.google.com/llms.txt`.
> Data latihan AI coding bisa jadi belum mengenal Interactions/Decisions API, jadi **jangan menebak sintaks**.

### 6.2 Model Gemini: data terverifikasi
**Sumber:** halaman *Rate Limit* AI Studio (akun kamu, Free tier) + docs `deprecations.md`, `pricing.md`, `rate-limits.md`, dicek **29 Nov 2026**.
**Aturan umum:** limit berlaku **per project** (bukan per key); **RPD reset tengah malam waktu Pasifik ≈ 15.00 WIB**.

**✅ DIPAKAI**
| Peran di RUPA | Model ID | RPM | RPD (free) | Catatan |
|---|---|---|---|---|
| **Utama**: 3 konsep Brand Kit | `gemini-4-hydrogen` | 5 | **20** | Gemini 4 generasi terbaru (rilis 12 Nov 2026), free tier tersedia |
| Cadangan utama #1 | `gemini-3.8-flash` | 5 | 20 | Flash terpintar |
| Cadangan utama #2 | `gemini-3.6-flash` | 5 | 20 | |
| **Pekerja harian**: refine, ide, caption, headline, naskah | `gemini-3.5-flash-lite` | 15 | **500** | |
| Cadangan pekerja | `gemini-3.1-flash-lite` | 15 | 500 | Shutdown paling cepat 7 Mei 2027, aman |
| **Skor & ranking** (Brand Consistency Score, Trend Matcher) | `gemini-decision-1` | **200** | **10.000** | Decisions API, 0 token output |
| Bonus voice over | `gemini-3.8-flash-lite-tts` / `gemini-3.8-flash-tts` | 3 | 10 | |
| Stretch "Cek tren" (grounding) | `gemini-2.5-flash-lite` | 10 | 20 | Grounding gratis hanya untuk keluarga 2.5. Akses project baru mungkin dibatasi, **uji di S0** |

> Satu project = setiap model punya kuota RPD sendiri. Rantai fallback Hydrogen → 3.8 Flash → 3.6 Flash memberi **±60 panggilan "premium"/hari** secara sah (bukan dengan membuat banyak project).

**❌ JANGAN DIPAKAI**
| Model | Alasan |
|---|---|
| `gemini-2.5-flash`, `gemini-2.5-pro` | **Shutdown 1 Des 2026** (dialihkan otomatis ke model lain) |
| `gemini-3.5-flash`, `gemini-3.7-flash` | Sudah dihapus dari AI Studio; request dialihkan ke 3.6/3.8 |
| `gemini-3.1-flash-tts-preview`, `gemini-2.5-*-tts` | Shutdown 18 Des 2026 |
| `gemini-3-pro-preview`, `gemini-3.1-flash-lite-preview`, semua `gemini-2.0-*` | Sudah shutdown |
| Imagen 3/4, Veo 2/3/3.1 | Sudah shutdown |
| `gemini-4-carbon`, `gemini-4-argon`, `gemini-4-neon` | **Tidak tersedia di Free tier** |
| Semua Nano Banana (`gemini-nano-banana-2.1`, `gemini-3.1-flash-image`, `gemini-3-pro-image`, `gemini-3.1-flash-lite-image`, `gemini-2.5-flash-image`) | **Kuota free 0** |
| `gemini-omni-*` (video), `genie-4`, Lyria | Paid only / tidak relevan |
| Search grounding pada Gemini 3/4 | **Tidak tersedia di Free tier** |

**Aturan desain dari kuota (WAJIB):**
1. **3 konsep = 1 panggilan** ke model utama.
2. Semua teks lain memakai **Flash-Lite** (500/hari).
3. Semua skor/ranking memakai **Decisions API** (10.000/hari).
4. **`AI_MODE=mock` sebagai default saat development** (fixture JSON). Panggilan asli hanya ketika menguji fitur itu.
5. **Cache** respons berdasarkan hash input.
6. **Fallback berantai:** model → cadangan → fixture dengan flag `fallback: true`. Demo tidak boleh mati.
7. **Buat project + API key baru khusus RUPA.** Project "9router" yang sekarang sudah dipakai tool lain dan menghabiskan kuota yang sama.
8. **Hari presentasi:** jangan memakai model utama sebelum demo. Cek sisa kuota di AI Studio → Rate Limit.
9. **Lindungi deploy publik** dengan passcode + rate limit per IP.

### 6.3 Alur sistem
```
Browser (Next.js client)                           Server (Route Handlers)                     Gemini
Wizard ──────────────── POST /api/brand/concepts ─► Interactions + schema, cache, fallback ──► 4-hydrogen
   ▼ 3 konsep
Color Engine (client): palet + WCAG + ekstrak warna logo
   ▼
Editor ─ edit manual (lokal)
       └ "Perbaiki dgn AI" ─ POST /api/brand/refine ─────────────────────────────────────────► 3.5-flash-lite
   ▼
BRAND KIT (Zustand + localStorage, versi)
   ├─ Guideline + Ekspor (PDF/MD/JSON/CSS/PNG)  ← tanpa API
   ├─ Ide Konten ─ POST /api/trends/rank ───────────────────────────────────────────────────► decision-1
   │             └ POST /api/ideas ─────────────────────────────────────────────────────────► 3.5-flash-lite
   ├─ Caption ─── POST /api/caption ─────────────────────────────────────────────────────────► 3.5-flash-lite
   │           └ POST /api/score ───────────────────────────────────────────────────────────► decision-1
   ├─ Poster ──── React → PNG (render tanpa API) + POST /api/caption (mode headlineVariants)
   └─ Video ───── POST /api/script (+ /api/tts bonus) ──────────────────────────────────────► 3.5-flash-lite / tts
```

### 6.4 Struktur folder
```
proyek/
├── _arsip_igen_v1/                  ← proyek lama (disimpan, TIDAK dipakai)
├── contoh referensi dari dosen.../  ← JANGAN disentuh
└── rupa/                            ← SEMUA SESI S1+ DIBUKA DI FOLDER INI
    ├── CLAUDE.md                     ← aturan proyek (dibaca otomatis tiap sesi)
    ├── PROGRESS.md                   ← catatan serah-terima antar sesi
    ├── docs/IMPLEMENTATION_PLAN.md   ← file ini (dipindah di S0)
    ├── app/
    │   ├── page.tsx                  ← landing
    │   ├── wizard/page.tsx
    │   ├── concepts/page.tsx
    │   ├── brand/[id]/page.tsx       ← editor
    │   ├── brand/[id]/guideline/page.tsx
    │   ├── brand/[id]/print/page.tsx
    │   ├── studio/ideas/page.tsx
    │   ├── studio/poster/page.tsx
    │   ├── studio/video/page.tsx
    │   ├── pricing/page.tsx
    │   ├── spike/page.tsx            ← S1 (hapus di S11)
    │   └── api/
    │       ├── health/route.ts
    │       ├── brand/concepts/route.ts
    │       ├── brand/expand/route.ts     ← hanya jika Rencana B di S2 dipakai
    │       ├── brand/refine/route.ts
    │       ├── trends/rank/route.ts
    │       ├── ideas/route.ts
    │       ├── caption/route.ts
    │       ├── score/route.ts
    │       ├── script/route.ts
    │       └── tts/route.ts          ← bonus
    ├── components/{ui,poster,brand,wizard,studio}/
    ├── lib/
    │   ├── gemini.ts                 ← server-only: interactions + decisions, router model, mock, cache, fallback
    │   ├── schemas.ts                ← Zod
    │   ├── prompts.ts
    │   ├── color.ts
    │   ├── fonts.ts
    │   ├── export.ts
    │   ├── credits.ts
    │   └── store.ts
    ├── data/
    │   ├── trends.json
    │   ├── moments-id.json
    │   └── fixtures/kopi-senja/*.json
    ├── scripts/check-models.mjs      ← S0: cek akses model
    ├── .env.local                    ← TIDAK di-commit
    └── .env.example
```

### 6.5 Environment (`.env.local`)
```
GEMINI_API_KEY=                          # project AI Studio KHUSUS RUPA
MODEL_PRIMARY=gemini-4-hydrogen
MODEL_PRIMARY_FALLBACKS=gemini-3.8-flash,gemini-3.6-flash
MODEL_WORKHORSE=gemini-3.5-flash-lite
MODEL_WORKHORSE_FALLBACKS=gemini-3.1-flash-lite
MODEL_DECISION=gemini-decision-1
MODEL_TTS=gemini-3.8-flash-lite-tts
MODEL_GROUNDING=gemini-2.5-flash-lite    # kosongkan jika uji S0 gagal
AI_MODE=mock                             # mock | live   (default mock!)
DEMO_PASSCODE=
```
> Key **tanpa** awalan `NEXT_PUBLIC_`. `.env.local` tidak boleh di-commit atau tampil di slide.

### 6.6 Kurasi font
| Mood | Heading | Body |
|---|---|---|
| Hangat & Rumahan | Fraunces | Nunito |
| Minimalis Bersih | DM Sans | Inter |
| Ceria & Colorful | Baloo 2 | Poppins |
| Elegan & Mewah | Playfair Display | Lato |
| Natural & Organik | Lora | Work Sans |
| Bold & Streetwear | Bebas Neue | Montserrat |

### 6.7 Color Engine
- Harmoni hue: *analogous*, *complementary*, *triadic*, *split-complementary*. Mood → harmoni & saturasi (Elegan → analogous + saturasi rendah; Ceria → triadic + saturasi tinggi; dst.).
- **WCAG 2.1 contrast ratio**; jika < 4.5, lightness digeser otomatis. Badge "✅ Lolos AA / ⚠️ Sulit dibaca" live di editor.

### 6.8 Brand Consistency Score (Decisions API + aturan kode)
Satu panggilan `decisions.create` dengan input = Brand Kit ringkas + caption, dan beberapa pertanyaan:
| Key | Tipe | Pertanyaan |
|---|---|---|
| `tone_match` | score (5 level) | Seberapa sesuai gaya bahasa caption dengan tone of voice brand? |
| `persona_fit` | score (5 level) | Seberapa relevan caption untuk persona target? |
| `has_clear_cta` | noul | Apakah caption punya ajakan bertindak yang jelas? |
| `language_style` | choice | formal / santai / gaul / campur_daerah (dibandingkan dengan pilihan wizard di kode) |

Skor akhir (dihitung di kode): rubrik Decisions **70%** + aturan kode **30%** (kata terlarang, panjang sesuai platform, ada hashtag brand). Tampilkan rincian per item + **confidence**.

---

## 7. Protokol Kerja Per-Sesi

### 7.1 Kenapa per sesi?
Setiap sesi AI mulai dengan konteks bersih. Kesinambungan dijaga oleh **3 file**, bukan oleh riwayat chat:
1. **`rupa/CLAUDE.md`**: aturan tetap proyek, dibaca otomatis setiap sesi.
2. **`rupa/PROGRESS.md`**: status terkini, keputusan, dan catatan serah-terima, diperbarui di akhir setiap sesi.
3. **`rupa/docs/IMPLEMENTATION_PLAN.md`**: sesi hanya membaca **Bagian 6 + brief sesinya**.

### 7.2 Prompt pembuka sesi (tempel di awal setiap sesi S1–S12)
```
Kita mengerjakan proyek RUPA. Sesi ini: [SN — Nama Sesi].
1. Baca CLAUDE.md dan PROGRESS.md.
2. Baca docs/IMPLEMENTATION_PLAN.md HANYA Bagian 6 dan brief "[SN]" di Bagian 8.
3. Jika menyentuh Gemini, baca docs .md resmi yang disebut di Bagian 6.1 sebelum menulis kode.
4. Kerjakan HANYA cakupan [SN]. Jangan mengerjakan sesi lain.
5. Selesai jika semua Kriteria Selesai terpenuhi dan sudah diuji. Lalu perbarui PROGRESS.md dan git commit "SN: <ringkasan>".
```

### 7.3 Penutup sesi (wajib)
- Jalankan `npm run build` dan `npm run lint` (dan `npx vitest run` jika ada test). Semua harus lulus.
- **Uji Kriteria Selesai sendiri di browser.** Jangan percaya klaim "sudah jalan".
- Perbarui `PROGRESS.md` dengan format:
  ```
  ## SN — <nama> — SELESAI <tanggal jam>
  - Dibuat/diubah: <file utama>
  - Keputusan/deviasi dari plan: <...>
  - Masalah diketahui: <...>
  - Catatan untuk sesi berikutnya: <...>
  ```
- `git commit`. Lalu **tutup sesi** dan buka sesi baru untuk fase berikutnya.
- Jika konteks sesi sudah terasa berat sebelum selesai: berhenti, tulis status di PROGRESS.md (tandai "BELUM SELESAI"), commit, dan lanjutkan di sesi baru dengan prompt yang sama.

### 7.4 Urutan & dependensi
```
S0 ─┬─ S1 (spike PNG) ───────────────────────┐
    ├─ S2 (fondasi AI) ─ S3 (wizard) ─ S4 (editor) ─ S5 (guideline+ekspor)
    │                                         │
    └─ S6 (data tren & momen) ← bisa kapan saja setelah S0, paralel
                                              ▼
       S7 (ide+caption+skor) ─ S8 (poster; butuh S1) ─ S9 (video) ─ S10 (monetisasi) ─ S11 (demo-proof+deploy) ─ S12 (presentasi)
```
- **Boleh paralel (2 sesi bersamaan):** S1 ‖ S2, dan S6 ‖ sesi apa pun. Semua sesi berbagi **satu folder `rupa/` dan satu git**, jadi:
  - sesi paralel **tidak boleh mengedit file yang sama** (S1: `lib/fonts.ts`, `components/poster/*`, `app/spike/*`, `app/layout.tsx`; S2: `lib/*` lainnya, `app/api/*`, `data/fixtures/*`; S6: `data/trends.json`, `data/moments-id.json`, schema/test-nya);
  - commit **hanya file milik sesi sendiri** (`git add <file...>`, **jangan** `git add -A` / `git add .`);
  - PROGRESS.md hanya **ditambah di bagian bawah**, jangan ditulis ulang;
  - jika keduanya butuh `npm install`, jalankan bergantian.
- Selain itu kerjakan berurutan.

### 7.5 Jadwal
| Hari 1 | | Hari 2 | |
|---|---|---|---|
| 08.00–09.00 | **S0** Persiapan | 08.00–09.00 | **S6** Data (jika belum) |
| 09.00–10.30 | **S1** Spike PNG ‖ **S2** dimulai | 09.00–11.00 | **S7** Ide + caption + skor |
| 10.30–13.00 | **S2** Fondasi AI | 11.00–14.00 | **S8** Poster Studio |
| 13.30–16.00 | **S3** Wizard + konsep | 14.00–15.00 | **S9** Naskah video |
| 16.00–18.30 | **S4** Editor | 15.00–16.30 | **S10** Monetisasi + landing |
| 19.00–21.30 | **S5** Guideline + ekspor | 16.30–18.00 | **S11** Demo-proof + deploy |
| (malam) | **S6** Data, jika sempat | 18.00–21.00 | **S12** Presentasi |

**Target akhir Hari 1:** Wizard → 3 konsep → edit → guideline → ekspor jalan end-to-end. Ini sudah layak demo.

---

## 8. Brief Sesi

> Format setiap brief: **Tujuan · Prasyarat · Tugas · Kriteria Selesai · Jangan**.

### S0 — Persiapan & Scaffold (dijalankan dari folder `proyek/`)
**Tujuan:** proyek baru siap dikerjakan per sesi.
**Prasyarat:** tidak ada.
**Urutan (penting):** ① langkah manual awal → ② AI: arsip + scaffold → ③ **JEDA: kamu menempel API key** → ④ AI: cek model + commit.

**① Manual (kamu sendiri, sebelum/selama sesi):**
- [ ] Di AI Studio: buat **project baru "rupa"** + **API key baru**.
- [ ] Sebar Google Form survei UMKM (Bagian 3).

**② Tugas AI:**
- [ ] Buat `_arsip_igen_v1/` lalu **pindahkan** (jangan hapus): `igen/`, `igen.zip`, `PROYEK_IGEN.md`, `igen_slide_presentasi.md`, `IGen_Slide_Presentasi.pptx`, `presentation_igen.html`, `presentation_igen.marp.md`, `assets/`, `verify_svgs.py`, `graphify-out/`, `online+retail+ii/`. **Folder referensi dosen tidak disentuh.**
- [ ] Scaffold **tanpa prompt interaktif** (shell AI tidak bisa menjawab pertanyaan). Cek dulu flag yang benar dengan `npx create-next-app@latest --help` dan `npx shadcn@latest init --help`. Perkiraan: `npx create-next-app@latest rupa --ts --tailwind --eslint --app --no-src-dir --import-alias "@/*" --use-npm --yes`, lalu di `rupa/`: `npx shadcn@latest init -d`, `npm i @google/genai@latest zod zustand culori html-to-image colorthief motion lucide-react server-only`, `npm i -D vitest`.
- [ ] **Uji path:** folder proyek mengandung `!` (`D:\! Kuliah\...`), dan `!` dikenal bisa merusak resolusi modul di bundler. Jalankan `npm run dev` **dan** `npm run build` sekarang. Jika muncul error "Module not found"/resolusi yang terkait path, **pindahkan `rupa/` ke `D:\rupa`** (tanpa `!`), catat di PROGRESS.md, dan pakai path baru untuk semua sesi.
- [ ] Pindahkan `IMPLEMENTATION_PLAN.md` ke `rupa/docs/IMPLEMENTATION_PLAN.md`.
- [ ] Buat `rupa/CLAUDE.md` (isi di bawah), `rupa/PROGRESS.md` (judul + entri S0), `.env.example`, dan pastikan `.gitignore` memuat `.env*.local`.
- [ ] Buat `scripts/check-models.mjs`: membaca `.env.local`, mengirim 1 request kecil ke setiap model di 6.5 (Interactions API; `gemini-decision-1` via Decisions API; `gemini-2.5-flash-lite` dengan tool `google_search`), lalu mencetak tabel OK/gagal + pesan error.
- [ ] Buat `app/api/health/route.ts` → `{ ok: true, mode: process.env.AI_MODE }`.
- [ ] `git init` di `rupa/` + commit "S0: scaffold".

**③ JEDA — AI berhenti dan meminta kamu:** salin `.env.example` → `rupa/.env.local`, lalu tempel API key **langsung di file itu**. **Jangan menempel key ke chat.** Beri tahu AI jika sudah.

**④ Tugas AI (setelah jeda):**
- [ ] Jalankan `node scripts/check-models.mjs` **1× saja** (±7 request). Catat hasilnya di PROGRESS.md.

**Isi `rupa/CLAUDE.md`:**
```md
# RUPA — aturan proyek
Brand Kit Generator + Content Studio untuk UMKM. Next.js App Router + TS + Tailwind + shadcn. Bahasa UI: Indonesia awam.
## Perintah
- dev: npm run dev · build: npm run build · lint: npm run lint · test: npx vitest run
## Aturan wajib
- Gemini HANYA dipanggil di server (route handler / lib/gemini.ts dengan import "server-only"). Key tanpa NEXT_PUBLIC_.
- Pakai @google/genai: Interactions API (ai.interactions.create) untuk teks/JSON, Decisions API (ai.decisions.create, apiVersion v1beta) untuk skor. JANGAN generateContent, JANGAN @google/generative-ai.
- Sebelum menulis kode Gemini, baca docs .md resmi (lihat docs/IMPLEMENTATION_PLAN.md Bagian 6.1). Jangan menebak sintaks.
- ID model hanya dari env (lihat .env.example). Jangan memakai model di daftar "JANGAN DIPAKAI" (Bagian 6.2).
- AI_MODE=mock adalah default. Jangan memanggil API asli kecuali sedang menguji fitur itu; model utama hanya 20 request/hari.
- Semua output AI: structured output + validasi Zod (lib/schemas.ts). Font/mood/gaya foto hanya dari daftar kurasi.
- Kode menghitung (warna, kontras, skor), kode merender (poster). AI hanya menyarankan isi.
- Setiap respons AI membawa source: "live" | "mock" | "fallback"; UI wajib menampilkan banner "Mode contoh" jika bukan live.
- Kerjakan hanya cakupan sesi aktif. Akhiri sesi: build+lint lulus → TAMBAHKAN entri di bawah PROGRESS.md (jangan tulis ulang) → git add hanya file sesi ini (jangan -A / .) → git commit.
- Jangan pernah meminta atau menerima API key lewat chat; key hanya di .env.local.
- Folder di luar rupa/ (arsip, referensi dosen) tidak boleh disentuh.
```

**Kriteria Selesai:** `npm run dev` **dan** `npm run build` lulus (path aman); `/api/health` OK; `check-models` menunjukkan minimal `gemini-4-hydrogen`, `gemini-3.5-flash-lite`, `gemini-decision-1` OK (catat hasil `gemini-2.5-flash-lite`+grounding di PROGRESS.md); commit ada.
**Jangan:** menghapus file apa pun; membuat fitur.

---

### S1 — Spike Ekspor Poster PNG ⚠️ (risiko teknis #1)
**Tujuan:** membuktikan poster React bisa diekspor ke PNG dengan font custom yang benar.
**Prasyarat:** S0.
**Tugas:**
- [ ] `lib/fonts.ts`: 12 font (6.6) via `next/font/google` sebagai CSS variable + `FONT_OPTIONS {id,label,cssVar,role}`; pasang semua variable di `app/layout.tsx`.
- [ ] `components/poster/PosterCanvas.tsx`: node ukuran asli 1080×1080 / 1080×1920 (`size: "feed"|"story"`), ditampilkan mengecil memakai `transform: scale()`, dengan `ref` ke node asli.
- [ ] `app/spike/page.tsx`: poster contoh (latar warna, heading Playfair Display, body Lato, satu gambar) + tombol "Unduh PNG" (`html-to-image` `toPng`, `pixelRatio: 1`, menunggu `document.fonts.ready`).

**Kriteria Selesai:** di **jendela incognito**, PNG hasil unduhan berukuran 1080×1080 dengan **font yang benar** (bukan fallback). Jika gagal setelah 45 menit → pakai `next/og` (Satori) dengan file TTF, dan catat keputusan di PROGRESS.md.
**Jangan:** membuat template poster final (itu S8).

---

### S2 — Fondasi AI, Schema, Color Engine
**Tujuan:** lapisan AI dan logika inti siap dipakai semua fitur.
**Prasyarat:** S0. **Baca dulu:** `interactions-overview.md`, `structured-output.md`, `decisions-api.md`.
**Tugas:**
- [ ] `lib/schemas.ts` (Zod v4): enum `MOOD`, `HEADING_FONTS`, `BODY_FONTS`, `PHOTO_STYLE` (`"flat lay terang"`, `"lifestyle natural"`, `"close-up produk dramatis"`, `"candid behind-the-scenes"`, `"studio minimalis"`); `WizardAnswers`; `BrandKit` (struktur 4.1, palette **tidak** diisi AI); `BrandConceptSet` (3 × `{conceptName, oneLiner, brandKit}`); `RefineRequest/Result`; `ContentIdeaList`; `Caption`; `HeadlineVariants`; `VideoScript`; `ScoreResult`.
- [ ] `lib/gemini.ts` (`import "server-only"`):
  - `generateJson(task, prompt, schema)` → Interactions API dengan `response_format` JSON schema; router: `concepts` → PRIMARY + FALLBACKS, lainnya → WORKHORSE + FALLBACKS; retry 2× untuk 429/503 lalu fallback model, lalu fallback fixture `{fallback:true}`.
  - `decide(input, questions)` → Decisions API (`apiVersion: "v1beta"`, model `MODEL_DECISION`).
  - `AI_MODE=mock` → baca `data/fixtures/kopi-senja/<task>.json` tanpa API.
  - Cache in-memory per hash(task+prompt).
  - **Hasil fixture/fallback tidak boleh tampil diam-diam sebagai hasil asli.** Setiap respons membawa `{ source: "live" | "mock" | "fallback" }`, dan UI (S3 dst.) wajib menampilkan banner **"Mode contoh"** jika bukan `live`. Tanpa ini, user yang mengetik "Batik Ayu" bisa mendapat Kopi Senja tanpa sadar.
- [ ] `lib/prompts.ts`: `conceptsPrompt(answers)` dengan peran "brand strategist senior untuk UMKM Indonesia", wajib memilih dari daftar kurasi, 3 konsep yang **benar-benar berbeda arah**, bahasa Indonesia awam.
- [ ] `lib/color.ts`: hex↔oklch (culori), `harmonies`, `contrastRatio` (WCAG 2.1), `ensureContrast`, `buildPalette(baseHex, mood)` → `{primary, secondary, accent, neutralDark, neutralLight}`. Test vitest (hitam vs putih = 21).
- [ ] Fixture lengkap `data/fixtures/kopi-senja/` untuk semua task (concepts, refine, ideas, caption, headlines, script, score, trends-rank).
- [ ] `app/api/brand/concepts/route.ts` (`maxDuration = 60`).

**⚠️ Risiko: panggilan 3 konsep adalah panggilan AI paling berat** (3 BrandKit bersarang dalam 1 schema, model 5 RPM, batas 60 detik; docs memperingatkan schema yang terlalu besar/bersarang bisa ditolak).
- **Rencana A:** 1 panggilan → 3 BrandKit lengkap.
- **Rencana B (pakai jika A ditolak schema-nya atau > 45 detik):** model utama hanya membuat **3 konsep ringan** `{conceptName, oneLiner, mood, headingFont, bodyFont, baseColorHex, toneAdjectives[3], tagline}`. Setelah user memilih, **hanya konsep terpilih** diperluas menjadi BrandKit lengkap lewat Flash-Lite (`/api/brand/expand`). UI tidak berubah, dan panggilan premium jadi lebih kecil.

**Kriteria Selesai:** mode mock → `POST /api/brand/concepts` mengembalikan 3 konsep valid; mode live → **1 kali** uji berhasil dengan **latensi dicatat** dan schema diterima (jika gagal/lambat → terapkan Rencana B dan catat di PROGRESS.md); vitest lulus.
**Jangan:** membuat UI.

---

### S3 — Wizard + Pilih Konsep ⭐
**Tujuan:** user bisa menjawab wizard dan memilih 1 dari 3 konsep.
**Prasyarat:** S2.
**Tugas:**
- [ ] `lib/store.ts`: Zustand + persist: `brands`, `activeBrandId`, `credits`, `plan`, `addBrand`, `updateBrand`, `saveVersion`.
- [ ] `app/wizard/page.tsx`: 10 langkah (4.1), satu pertanyaan per layar, progress bar, tombol kembali; kartu sifat (pilih 3), kartu mood bergambar, chip, upload logo + ekstrak warna (colorthief), color picker opsional.
- [ ] Loading state menarik (10–20 detik) + error ramah + tombol "Pakai contoh".
- [ ] Komponen `SourceBanner` ("Mode contoh: hasil ini bukan dari AI untuk brand-mu") yang muncul setiap kali `source !== "live"`. Dipakai ulang di semua halaman berikutnya.
- [ ] `app/concepts/page.tsx`: 3 kartu berdampingan; tiap kartu berisi swatch palet (`buildPalette`), contoh font, mini poster (memakai `PosterCanvas` dari S1 atau versi sederhana), contoh caption, dan tombol "Pilih ini" → simpan ke store → `/brand/[id]`.

**Kriteria Selesai:** isi wizard "Kopi Senja" (mock) → 3 konsep tampil → pilih → tersimpan dan pindah ke editor (halaman kosong sementara OK). Tampilan rapi di mobile.
**Jangan:** membuat editor (S4).

---

### S4 — Editor Brand Kit ⭐
**Tujuan:** semua bagian Brand Kit bisa diedit, dengan preview live.
**Prasyarat:** S3.
**Tugas:**
- [ ] `app/brand/[id]/page.tsx`: 2 kolom. Kiri: tab Strategi / Verbal / Visual / Aturan. Kanan: preview live (mini poster + caption contoh).
- [ ] `components/brand/PaletteEditor` (color picker per peran + `ContrastBadge` live), `FontPicker` (daftar kurasi), editor teks/list (tagline, kata do/don't, hashtag, persona).
- [ ] Tombol **"✨ Perbaiki dengan AI · 1 kredit"** per bagian + input instruksi → `app/api/brand/refine/route.ts` (workhorse) → hanya bagian itu yang diganti; kredit berkurang.
- [ ] "Simpan versi" + daftar versi + "Kembalikan".

**Kriteria Selesai:** ganti warna → badge kontras berubah live; refine tagline (mock) → hanya tagline berubah dan kredit −1; reload halaman → data tetap ada.
**Jangan:** ekspor (S5).

---

### S5 — Guideline, Print-PDF, Ekspor & Impor
**Tujuan:** Brand Kit tampil sebagai dokumen profesional dan bisa dibawa ke mana saja.
**Prasyarat:** S4 (PNG export dari S1).
**Tugas:**
- [ ] `app/brand/[id]/guideline/page.tsx`: tampilan guideline (swatch + HEX + badge WCAG, contoh font, persona card, tone do/don't, tagline, aturan visual).
- [ ] `app/brand/[id]/print/page.tsx` + `@media print` → "Save as PDF".
- [ ] `lib/export.ts`: `toPromptPack` (Markdown instruksi brand untuk Custom GPT/Gem/Claude Project, diakhiri "Selalu ikuti panduan ini"), `toJSON` (dengan `schemaVersion`), `toCssVariables`, `toTailwindTokens`, `toCanvaList`, `importBrandFromJson` (validasi Zod).
- [ ] Ringkasan 1 halaman PNG (mesin ekspor S1) dengan watermark untuk paket Gratis.
- [ ] Dropdown "Ekspor" yang mengecek paket di `lib/credits.ts`; paket Gratis → dialog upgrade (link `/pricing`), kecuali ringkasan PNG.

**Kriteria Selesai:** semua format terunduh; Prompt Pack ditempel ke Gemini/ChatGPT dan dipahami; impor JSON memulihkan brand.
**Jangan:** halaman pricing lengkap (S10). Cukup gating + dialog.

---

### S6 — Data Kurasi: Tren & Kalender Momen (boleh paralel)
**Tujuan:** dataset kecil milik sendiri.
**Prasyarat:** S0.
**Tugas:**
- [ ] `data/trends.json`: 20–30 entri `{id, nama, deskripsi, contohEksekusi, cocokUntuk[], platform[], tanggalKurasi, sumber}`. **Sumber harus URL nyata yang sudah dibuka/diverifikasi** (TikTok Creative Center, Google Trends, artikel). Jangan mengarang sumber.
- [ ] `data/moments-id.json`: momen marketing Indonesia Des 2026–Des 2027 `{id, nama, tanggalMulai, tanggalSelesai, ideAngle, kategoriCocok[]}` (Tahun Baru, Imlek, Ramadan, Lebaran, 17 Agustus, Harbolnas 9.9–12.12, gajian, Hari Batik, Natal, dll.). Tanggal hari raya diverifikasi.
- [ ] Skema Zod untuk keduanya + test validasi file.

**Kriteria Selesai:** kedua file valid terhadap Zod; setiap sumber dapat dibuka.
**Jangan:** membuat UI.

---

### S7 — Ide Konten + Caption + Brand Consistency Score ⭐
**Tujuan:** konten on-brand dengan skor yang bisa dipertanggungjawabkan.
**Prasyarat:** S2, S5 (store brand), S6. **Baca dulu:** `decisions-api.md`.
**Tugas:**
- [ ] `app/api/trends/rank/route.ts`: 1 panggilan `decide()` → 1 pertanyaan `score` per tren (relevansi terhadap brand, 4 level) → kembalikan 5 teratas.
- [ ] `app/api/ideas/route.ts`: Brand Kit + 5 tren + momen terpilih → `ContentIdeaList` (hook 3 detik, angle, format, tren/momen dipakai, alasan cocok).
- [ ] `app/api/caption/route.ts`: mode `caption` (caption + CTA + hashtag) dan mode `headlineVariants` (3 headline ≤ 6 kata, dipakai S8).
- [ ] `app/api/score/route.ts`: rubrik 6.8 via `decide()` + aturan kode → skor 0–100 + rincian + confidence.
- [ ] `app/studio/ideas/page.tsx`: pilih tujuan, platform, momen (default momen terdekat) → kartu ide → "Buat caption" → caption + kartu skor (angka besar + progress bar + rincian per rubrik + confidence).
- [ ] Setiap aksi memotong kredit sesuai 5.2.

**Kriteria Selesai:** mock & live: ide menyebut tren/momen; caption yang sengaja diberi kata terlarang mendapat skor turun dengan alasan yang terlihat.
**Jangan:** poster (S8).

---

### S8 — Poster Studio ⭐ (pembeda utama)
**Tujuan:** 3 poster berbeda isi, identitas sama persis.
**Prasyarat:** S1, S7.
**Tugas:**
- [ ] `components/poster/PosterPromo|PosterQuote|PosterProduct.tsx`: props `{brand, palette, size, headline, subtext, cta, productImage?, logo?, watermark}`; font dari CSS variable brand, kontras via `ensureContrast`, CTA badge warna accent, margin 6–8%, logo atau wordmark, auto-fit headline.
- [ ] `app/studio/poster/page.tsx`: pilih ide (dari store) atau isi manual, upload foto produk, pilih template & ukuran, **"Buat 3 variasi"** (1 panggilan `headlineVariants`), 3 poster berdampingan, teks bisa diedit (`contentEditable`), Unduh PNG per poster, watermark jika paket Gratis.
- [ ] Tombol "Salin prompt gambar AI" (prompt bergaya brand untuk Gemini app/Meta AI).

**Kriteria Selesai:** 3 PNG terunduh, jelas satu brand, teks tidak terpotong di feed & story.
**Jangan:** generate gambar dengan model AI (kuota free 0).

---

### S9 — Naskah Video (+ voice over bonus)
**Tujuan:** naskah siap rekam dengan HP.
**Prasyarat:** S7. **Baca dulu (jika TTS):** `speech-generation.md`.
**Tugas:**
- [ ] `app/api/script/route.ts` → `VideoScript` (15–30 detik: hook 0–3 detik, scene list `{no, detik, shot, teksLayar, voiceOver}`, **jenis/mood** audio, caption, CTA).
- [ ] `app/studio/video/page.tsx`: tabel storyboard + ekspor .md.
- [ ] *Bonus:* `app/api/tts/route.ts` + tombol "Dengarkan voice over" (`MODEL_TTS`, 10/hari). Hasil di-cache.

**Kriteria Selesai:** naskah tampil rapi dan bisa diunduh; tidak ada judul lagu berhak cipta.
**Jangan:** generate video.

---

### S10 — Monetisasi & Landing Page
**Tujuan:** model bisnis terlihat nyata di produk.
**Prasyarat:** S5, S7.
**Tugas:**
- [ ] `app/pricing/page.tsx`: tabel paket 5.2 + top-up + kartu Mitra B2B2C + **checkout simulasi** (label "Mode Demo") → mengubah `plan`/`credits` di store.
- [ ] Saldo kredit di navbar; setiap tombol AI menampilkan biaya kreditnya; kredit habis → dialog top-up.
- [ ] `app/page.tsx` landing: hero, "3 langkah", tabel "RUPA vs AI biasa", harga, CTA "Buat Brand Kit Gratis", "Coba contoh Kopi Senja".

**Kriteria Selesai:** alur Gratis → kredit habis → top-up simulasi → lanjut; gating ekspor dan watermark konsisten dengan tabel 5.2.

---

### S11 — Demo-Proofing & Deploy
**Tujuan:** demo tidak mungkin gagal.
**Prasyarat:** S10.
**Tugas:**
- [ ] Tombol "Coba contoh" memuat brand Kopi Senja lengkap 1 klik.
- [ ] Uji seluruh alur `AI_MODE=mock` **dan** `live`; perbaiki bug.
- [ ] Middleware passcode (`DEMO_PASSCODE`) + rate limit sederhana per IP di route `/api/*`.
- [ ] Hapus `app/spike`. Deploy ke Vercel (isi env), uji URL produksi.
- [ ] *Stretch (hanya jika S0 membuktikan grounding OK):* `/api/trends/live`: 2 langkah (`gemini-2.5-flash-lite` + `google_search` → teks; lalu Flash-Lite → JSON), cache per hari.
- [ ] **Rekam video demo cadangan** 2–3 menit (manual).

**Kriteria Selesai:** URL Vercel jalan dengan passcode; mode mock bisa dinyalakan di Vercel dalam 1 menit sebagai cadangan.

---

### S12 — Bahan Presentasi
**Tujuan:** slide + bukti side-by-side.
**Prasyarat:** S11.
**Tugas:**
- [ ] Buat 3 poster di ChatGPT/Gemini **dengan Prompt Pack** vs. 3 poster RUPA → gambar side-by-side.
- [ ] Rekap survei UMKM → grafik.
- [ ] Susun slide:
  1. Judul
  2. Pivot story (feedback dosen)
  3. Masalah
  4. Validasi pasar (data survei)
  5. Solusi (4 tahap Brand Kit + Content Studio)
  6. Kenapa bukan ChatGPT (tabel + side-by-side)
  7. Demo
  8. Arsitektur ("AI menyarankan, kode menjamin" + model routing & kuota)
  9. Model bisnis + unit economics
  10. Go-to-market (komunitas UMKM, kampus, Dinas Koperasi, TikTok "rebranding UMKM 5 menit", watermark viral loop)
  11. Roadmap (scraping tren, API Instagram, QRIS, foto produk AI di paid tier, ekspor Canva, self-host agensi)
  12. Penutup
- [ ] Latih jawaban Q&A (Bagian 10).

---

## 9. Cut List: jika waktu mepet

**JALUR INTI (wajib jadi):** S0 → S1 → S2 → S3 → S4 → S5 (Prompt Pack + JSON + PDF) → S7 (tanpa trend rank pun boleh) → S8 (1 template feed) → S11 (mock + video cadangan).

**Potong duluan (urut):**
1. Cek tren live (grounding) & voice over TTS
2. Riwayat versi brand
3. Ekspor CSS/Tailwind/Canva
4. Ukuran story
5. Template poster ke-2 & ke-3
6. Ekstrak warna dari logo
7. Trend Matcher Decisions API (pakai filter kategori biasa)
8. S9 naskah video (jadikan bagian dari ide konten)

---

## 10. Persiapan Tanya-Jawab

| Pertanyaan kemungkinan | Jawaban inti |
|---|---|
| "Apa bedanya dengan ChatGPT?" | Struktur + memori brand + output dirender kode sehingga konsisten 100%. Tunjukkan side-by-side. |
| "Brand Kit bisa diekspor ke ChatGPT, lalu buat apa pakai RUPA?" | Brand Kit sengaja portabel (produk sekali beli). Nilai berulangnya di Content Studio. Demo: ChatGPT + Prompt Pack tetap drift. |
| "Kalau Gemini/ChatGPT nanti bisa begini juga?" | Moat kami adalah data brand klien + workflow + kanal B2B2C + konteks lokal. Arsitektur model-agnostic (ID model di env). |
| "Bedanya dengan Canva?" | Canva menyediakan template, tapi strategi, warna, tone, dan isi tetap ditentukan sendiri. RUPA membuat strateginya dulu. Komplementer (ekspor ke Canva). |
| "Skor konsistensinya dari mana? Cuma dikarang AI?" | Gemini Decisions API memberi **probabilitas terkalibrasi** per rubrik + confidence, digabung aturan kode yang transparan. Bukan teks bebas. |
| "Trennya dari mana?" | Dataset kurasi bertanggal + sumber, di-ranking AI per brand. Scraping ada di roadmap. |
| "UMKM mau bayar?" | Data survei + Brand Kit sekali bayar yang murah + B2B2C (yang membayar bisa instansi pembina). |
| "Data klien aman?" | MVP menyimpan Brand Kit di browser user. Demo memakai free tier (konten bisa dipakai Google, jadi tanpa data sensitif). Produksi memakai paid tier (konten tidak dipakai) + prinsip UU PDP. |
| "Kenapa tidak generate gambar dengan AI?" | Disengaja: model gambar tidak gratis, mahal, dan tidak konsisten. Rendering kode = ±Rp0 dan 100% on-brand. Foto produk AI ada di roadmap paid tier. |

---

## 11. Checklist Best Practice

- [ ] Proyek lama hanya **diarsipkan**. Folder referensi dosen tidak disentuh.
- [ ] **Project + API key AI Studio khusus RUPA.** Key hanya di `.env.local` / env Vercel.
- [ ] Gemini hanya dipanggil dari server; **Interactions API + Decisions API**, bukan `generateContent`.
- [ ] Sintaks Gemini diambil dari **docs .md resmi**, bukan tebakan.
- [ ] ID model dari env; **tidak memakai model yang deprecated/shutdown/berbayar** (6.2).
- [ ] **`AI_MODE=mock` sebagai default.** Model utama (20/hari) dihemat untuk uji penting & demo; hari presentasi jangan dipakai sebelum demo.
- [ ] Output AI = structured output + validasi Zod; AI memilih dari daftar kurasi.
- [ ] Retry + cache + fallback berantai + fixture.
- [ ] **Satu fase = satu sesi.** Setiap sesi diakhiri build+lint lulus, PROGRESS.md diperbarui, dan git commit.
- [ ] Demo publik dilindungi passcode/rate limit; **video demo cadangan** siap.
- [ ] Klaim jujur: "dataset kurasi + ranking AI", bukan "real-time"; "naskah video", bukan "generate video"; "checkout simulasi".
- [ ] Font Google Fonts (OFL); saran audio berupa *jenis*, bukan lagu berhak cipta.
- [ ] Tidak memasukkan data pribadi nyata selama memakai free tier.
