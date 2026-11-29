#!/usr/bin/env node
// S0 — cek akses model Gemini untuk project RUPA.
// Membaca .env.local, mengirim 1 request kecil ke setiap model di .env (Bagian 6.5),
// lalu mencetak tabel OK/GAGAL + pesan error. Jalankan seperlunya saja (±8 request).
// Pemakaian: node scripts/check-models.mjs [model ...]   (tanpa argumen = semua model)
// Catatan: SDK otomatis mencoba ulang (default 5×, backoff) pada 429/503, jadi satu baris bisa lama.
//
// Sintaks mengikuti docs resmi AI Studio (dicek 29 Nov 2026):
//   interactions-overview.md, decisions-api.md, google-search.md, speech-generation.md

import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const envPath = resolve(root, ".env.local");

// --- Baca .env.local (parser kecil: dukung komentar `#` di akhir baris) ---
function loadEnv(path) {
  const env = {};
  for (const raw of readFileSync(path, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (/^(["']).*\1$/.test(value)) {
      value = value.slice(1, -1);
    } else {
      value = value.replace(/\s+#.*$/, "").trim();
      if (value.startsWith("#")) value = "";
    }
    env[key] = value;
  }
  return env;
}

if (!existsSync(envPath)) {
  console.error("✗ .env.local tidak ditemukan. Salin .env.example → .env.local lalu isi GEMINI_API_KEY.");
  process.exit(1);
}
const env = loadEnv(envPath);
const apiKey = env.GEMINI_API_KEY;
if (!apiKey) {
  console.error("✗ GEMINI_API_KEY kosong di .env.local.");
  process.exit(1);
}

const list = (v) => (v || "").split(",").map((s) => s.trim()).filter(Boolean);
const redact = (s) => String(s).split(apiKey).join("[REDACTED]");
const short = (s, n = 160) => {
  const t = redact(s).replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n) + "…" : t;
};

const ai = new GoogleGenAI({ apiKey, apiVersion: "v1beta" });

// --- Jenis uji ---
async function testText(model) {
  const r = await ai.interactions.create({
    model,
    input: "Balas dengan satu kata saja: OK",
  });
  return { detail: `teks: "${short(r.output_text ?? "(kosong)", 40)}"` };
}

async function testDecision(model) {
  const r = await ai.decisions.create({
    model,
    input: "Kopi susu gula aren ini enak, saya pasti beli lagi!",
    questions: {
      is_positive: { type: "noul", instructions: "Apakah ulasan ini positif?" },
    },
  });
  const a = r.answers?.is_positive;
  return { detail: `noul=${a?.noul} confidence=${a?.confidence}` };
}

async function testTts(model) {
  const r = await ai.interactions.create({
    model,
    input: [{ type: "user_input", content: [{ type: "text", text: "Halo!" }] }],
    response_format: { type: "audio" },
    generation_config: { speech_config: [{ voice: "Kore" }] },
  });
  const data = r.output_audio?.data;
  if (!data) throw new Error("respons tanpa audio (output_audio kosong)");
  return { detail: `audio ${Math.round((data.length * 3) / 4 / 1024)} KB` };
}

async function testGrounding(model) {
  const r = await ai.interactions.create({
    model,
    input: "Siapa presiden Indonesia saat ini? Jawab singkat.",
    tools: [{ type: "google_search" }],
  });
  const steps = r.steps ?? [];
  const searched = steps.some((s) => s.type === "google_search_call");
  const citations = steps
    .filter((s) => s.type === "model_output")
    .flatMap((s) => s.content ?? [])
    .flatMap((c) => c.annotations ?? [])
    .filter((a) => a.type === "url_citation").length;
  const grounded = searched || citations > 0;
  return {
    ok: grounded,
    detail: `google_search_call=${searched ? "ya" : "tidak"}, url_citation=${citations}` +
      (grounded ? "" : " → model menjawab tanpa grounding"),
  };
}

// --- Daftar uji dari env ---
const tests = [];
for (const m of [env.MODEL_PRIMARY, ...list(env.MODEL_PRIMARY_FALLBACKS)].filter(Boolean))
  tests.push({ role: "primary", model: m, run: testText });
for (const m of [env.MODEL_WORKHORSE, ...list(env.MODEL_WORKHORSE_FALLBACKS)].filter(Boolean))
  tests.push({ role: "workhorse", model: m, run: testText });
if (env.MODEL_DECISION) tests.push({ role: "decision", model: env.MODEL_DECISION, run: testDecision });
if (env.MODEL_TTS) tests.push({ role: "tts", model: env.MODEL_TTS, run: testTts });
if (env.MODEL_GROUNDING)
  tests.push({ role: "grounding", model: env.MODEL_GROUNDING + " +google_search", rawModel: env.MODEL_GROUNDING, run: testGrounding });

// Opsional: batasi ke model tertentu, mis. `node scripts/check-models.mjs gemini-4-hydrogen`
const only = process.argv.slice(2);
const selected = only.length ? tests.filter((t) => only.includes(t.rawModel ?? t.model)) : tests;
if (!selected.length) {
  console.error(`✗ Tidak ada model yang cocok dengan: ${only.join(", ")}`);
  process.exit(1);
}

console.log(`Cek ${selected.length} model (1 request per model)…\n`);

const rows = [];
for (const t of selected) {
  const started = Date.now();
  try {
    const res = await t.run(t.rawModel ?? t.model);
    rows.push({ peran: t.role, model: t.model, status: res.ok === false ? "GAGAL" : "OK", ms: Date.now() - started, info: res.detail });
  } catch (err) {
    const status = err?.status ?? err?.code ?? "";
    rows.push({ peran: t.role, model: t.model, status: "GAGAL", ms: Date.now() - started, info: short(`${status} ${err?.message ?? err}`) });
  }
}

console.table(rows);
const failed = rows.filter((r) => r.status !== "OK").length;
console.log(`\n${rows.length - failed}/${rows.length} OK.`);
process.exitCode = failed ? 1 : 0;
