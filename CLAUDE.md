# IGEN (d/h RUPA) — aturan proyek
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
