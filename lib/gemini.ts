// RUPA — lapisan AI (SERVER ONLY).
// Sintaks mengikuti docs resmi AI Studio (dibaca 29 Nov 2026): interactions-overview.md,
// structured-output.md, decisions-api.md + typings @google/genai 3.6.1.
//
// - generateJson(task, prompt, schema): Interactions API + response_format JSON schema.
//   Router: concepts → MODEL_PRIMARY (+fallbacks); lainnya → MODEL_WORKHORSE (+fallbacks).
//   Per model: 1 percobaan + maks 2 retry (hanya 429/408/5xx/timeout) → model berikutnya → fixture {source:"fallback"}.
// - decide(input, questions): Decisions API (apiVersion v1beta, MODEL_DECISION).
// - AI_MODE != "live" → fixture data/fixtures/kopi-senja/<task>.json tanpa API ({source:"mock"}).
// - Cache in-memory per hash(task+schema+system+prompt), HANYA untuk hasil live.
// - Retry bawaan SDK dimatikan per-request ({ retries: { strategy: "none" } }) karena default-nya
//   mencoba ulang 4–5× dengan backoff (S0: satu panggilan bisa ±18 menit). Semua percobaan memakai
//   satu batas waktu total (budgetMs) supaya route tidak melewati maxDuration = 60.
import "server-only";

import { createHash } from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { DecisionAnswers, type AiSource, type DecisionAnswer } from "./schemas";
import { FIXTURES, type FixtureTask } from "./fixtures";

// ---------------------------------------------------------------------------
// Tipe publik
// ---------------------------------------------------------------------------
export type JsonTask = "concepts" | "expand" | "refine" | "ideas" | "caption" | "headlines" | "script" | "trends-live";
export type DecisionTask = "score" | "trends-rank";

export type GroundedCitation = { title: string; url: string };
export type GroundedResult =
  | {
      ok: true;
      text: string;
      citations: GroundedCitation[];
      grounded: boolean;
      model: string;
      latencyMs: number;
      attempts: AttemptLog[];
    }
  | { ok: false; reason: string; latencyMs: number; attempts: AttemptLog[] };

export type AttemptLog = {
  model: string;
  attempt: number;
  ok: boolean;
  ms: number;
  status?: number | string;
  error?: string;
};

export type AiResult<T> = {
  data: T;
  source: AiSource;
  /** Model yang menghasilkan data (null untuk mock/fallback). */
  model: string | null;
  latencyMs: number;
  cached: boolean;
  attempts: AttemptLog[];
  /** Alasan singkat jika source = "fallback". */
  fallbackReason?: string;
};

export type GenerateOptions<T> = {
  /** system_instruction untuk Interactions API. */
  system?: string;
  /** Schema validasi ulang yang lebih ketat (mis. jumlah item). Default = `schema`. */
  validate?: z.ZodType<T>;
  /**
   * Rapikan output model sebelum validasi (mis. potong array yang kelebihan item). Batas jumlah tidak
   * dikirim ke grammar, jadi respons yang hampir benar jangan sampai dibuang hanya karena 4 tagline.
   */
  normalize?: (raw: unknown) => unknown;
  /** Batas waktu total semua percobaan (ms). Default 50 dtk (route maxDuration = 60). */
  budgetMs?: number;
  /** Nama fixture jika berbeda dari task. */
  fixture?: FixtureTask;
};

export type DecisionQuestion =
  | {
      type: "noul";
      instructions: string;
      criteria?: { true_description: string; false_description: string };
    }
  | { type: "choice"; instructions: string; criteria: Record<string, string> }
  | { type: "score"; instructions: string; criteria: string[] };

export type DecideOptions = {
  /** Fixture untuk mode mock/fallback. */
  task: DecisionTask;
  budgetMs?: number;
};

// ---------------------------------------------------------------------------
// Konfigurasi dari env (dibaca saat dipanggil, bukan saat modul dimuat)
// ---------------------------------------------------------------------------
const list = (v: string | undefined) =>
  (v ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export function aiMode(): "live" | "mock" {
  return process.env.AI_MODE === "live" ? "live" : "mock";
}

/** Rantai model untuk sebuah task (urutan = urutan fallback). */
export function modelsFor(task: JsonTask): string[] {
  const chain =
    task === "concepts"
      ? [process.env.MODEL_PRIMARY, ...list(process.env.MODEL_PRIMARY_FALLBACKS)]
      : [process.env.MODEL_WORKHORSE, ...list(process.env.MODEL_WORKHORSE_FALLBACKS)];
  const models = chain.filter((m): m is string => !!m);
  // AI_SINGLE_SHOT=1: hanya model pertama, tanpa retry (untuk uji live yang hemat kuota).
  return singleShot() ? models.slice(0, 1) : models;
}

const singleShot = () => process.env.AI_SINGLE_SHOT === "1";
const MAX_RETRIES = 2;
const DEFAULT_BUDGET_MS = 50_000;
const MIN_ATTEMPT_MS = 3_000;

// ---------------------------------------------------------------------------
// Klien (bisa diganti di test)
// ---------------------------------------------------------------------------
type Client = Pick<GoogleGenAI, "interactions" | "decisions">;
let clientFactory: (apiKey: string) => Client = (apiKey) => new GoogleGenAI({ apiKey, apiVersion: "v1beta" });
let cachedClient: { key: string; client: Client } | null = null;

function getClient(): Client | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!cachedClient || cachedClient.key !== apiKey) cachedClient = { key: apiKey, client: clientFactory(apiKey) };
  return cachedClient.client;
}

// ---------------------------------------------------------------------------
// JSON schema untuk model
// ---------------------------------------------------------------------------
/** Keyword yang dibuang dari schema yang dikirim: tidak didukung / memperbesar grammar. Divalidasi Zod. */
const STRIP_KEYS = new Set([
  "$schema",
  "minItems",
  "maxItems",
  "minLength",
  "maxLength",
  "pattern",
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
]);

function strip(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(strip);
  if (node && typeof node === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node)) {
      if (STRIP_KEYS.has(k)) continue;
      // `properties` berisi nama field, jangan buang field bernama sama dengan keyword.
      out[k] = k === "properties" ? Object.fromEntries(Object.entries(v as object).map(([pk, pv]) => [pk, strip(pv)])) : strip(v);
    }
    return out;
  }
  return node;
}

export function toModelJsonSchema(schema: z.ZodType): Record<string, unknown> {
  return strip(z.toJSONSchema(schema)) as Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Cache (hanya hasil live)
// ---------------------------------------------------------------------------
const CACHE_MAX = 200;
const cache = new Map<string, { data: unknown; model: string }>();

function cacheKey(parts: string[]) {
  return createHash("sha256").update(parts.join("\u0000")).digest("hex");
}
function cacheSet(key: string, value: { data: unknown; model: string }) {
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value as string);
  cache.set(key, value);
}

// ---------------------------------------------------------------------------
// Klasifikasi error
// ---------------------------------------------------------------------------
type ErrorInfo = { status?: number | string; retryable: boolean; message: string };

function classify(err: unknown): ErrorInfo {
  const e = err as { status?: unknown; statusCode?: unknown; code?: unknown; name?: string; message?: string };
  const rawStatus = e?.status ?? e?.statusCode ?? e?.code;
  const status = typeof rawStatus === "number" ? rawStatus : Number(rawStatus) || (rawStatus as string | undefined);
  const name = e?.name ?? "";
  const message = String(e?.message ?? err).replace(/\s+/g, " ").slice(0, 200);
  const isTimeout = name === "TimeoutError" || name === "AbortError" || /timed? ?out|aborted/i.test(message);
  // Timeout TIDAK di-retry di model yang sama: panggilan berat yang lambat tidak akan selesai pada
  // percobaan ulang dalam budget yang sama → langsung ke model berikutnya / fixture.
  const retryable =
    !isTimeout &&
    typeof status === "number" &&
    (status === 408 || status === 429 || (status >= 500 && status < 600));
  return { status: isTimeout && status === undefined ? "timeout" : status, retryable, message };
}

/** Error non-HTTP (JSON/Zod/status interaksi) → langsung pindah model. */
class OutputError extends Error {
  status = "bad_output";
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function log(task: string, a: AttemptLog) {
  const tail = a.ok ? "OK" : `GAGAL ${a.status ?? ""} ${a.error ?? ""}`;
  console.info(`[gemini] ${task} ${a.model} #${a.attempt} ${a.ms}ms ${tail}`);
}

// ---------------------------------------------------------------------------
// generateJson
// ---------------------------------------------------------------------------
export async function generateJson<T>(
  task: JsonTask,
  prompt: string,
  schema: z.ZodType<T>,
  opts: GenerateOptions<T> = {},
): Promise<AiResult<T>> {
  const started = Date.now();
  const validate = opts.validate ?? schema;
  const fixtureName = opts.fixture ?? (task as FixtureTask);

  if (aiMode() !== "live") {
    return { data: loadFixture(fixtureName, validate), source: "mock", model: null, latencyMs: 0, cached: false, attempts: [] };
  }

  const jsonSchema = toModelJsonSchema(schema);
  const key = cacheKey([task, JSON.stringify(jsonSchema), opts.system ?? "", prompt]);
  const hit = cache.get(key);
  if (hit) {
    return { data: hit.data as T, source: "live", model: hit.model, latencyMs: Date.now() - started, cached: true, attempts: [] };
  }

  const fallback = (reason: string, attempts: AttemptLog[]): AiResult<T> => {
    console.warn(`[gemini] ${task} → fixture fallback: ${reason}`);
    return {
      data: loadFixture(fixtureName, validate),
      source: "fallback",
      model: null,
      latencyMs: Date.now() - started,
      cached: false,
      attempts,
      fallbackReason: reason,
    };
  };

  const client = getClient();
  if (!client) return fallback("GEMINI_API_KEY kosong", []);

  const deadline = started + (opts.budgetMs ?? DEFAULT_BUDGET_MS);
  const attempts: AttemptLog[] = [];
  const maxRetries = singleShot() ? 0 : MAX_RETRIES;

  for (const model of modelsFor(task)) {
    for (let attempt = 1; attempt <= 1 + maxRetries; attempt++) {
      const left = deadline - Date.now();
      if (left < MIN_ATTEMPT_MS) return fallback("batas waktu habis", attempts);
      const t0 = Date.now();
      try {
        const interaction = await client.interactions.create(
          {
            model,
            input: prompt,
            ...(opts.system ? { system_instruction: opts.system } : {}),
            response_format: { type: "text", mime_type: "application/json", schema: jsonSchema },
            store: false,
          },
          { retries: { strategy: "none" }, timeout_ms: left },
        );
        if (interaction.status && interaction.status !== "completed") {
          throw new OutputError(`status interaksi: ${interaction.status}`);
        }
        const text = interaction.output_text;
        if (!text) throw new OutputError("output_text kosong");
        let parsed: unknown;
        try {
          parsed = JSON.parse(text);
        } catch {
          throw new OutputError("JSON tidak valid");
        }
        const result = validate.safeParse(opts.normalize ? opts.normalize(parsed) : parsed);
        if (!result.success) {
          throw new OutputError(`Zod: ${result.error.issues.slice(0, 3).map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
        }
        const ok: AttemptLog = { model, attempt, ok: true, ms: Date.now() - t0 };
        attempts.push(ok);
        log(task, ok);
        cacheSet(key, { data: result.data, model });
        return { data: result.data, source: "live", model, latencyMs: Date.now() - started, cached: false, attempts };
      } catch (err) {
        const info = err instanceof OutputError ? { status: err.status, retryable: false, message: err.message } : classify(err);
        const fail: AttemptLog = { model, attempt, ok: false, ms: Date.now() - t0, status: info.status, error: info.message };
        attempts.push(fail);
        log(task, fail);
        if (!info.retryable || attempt > maxRetries) break; // → model berikutnya
        await sleep(Math.min(1000 * attempt, Math.max(0, deadline - Date.now() - MIN_ATTEMPT_MS)));
      }
    }
  }
  return fallback("semua model gagal", attempts);
}

// ---------------------------------------------------------------------------
// decide (Decisions API)
// ---------------------------------------------------------------------------
export async function decide(
  input: string,
  questions: Record<string, DecisionQuestion>,
  opts: DecideOptions,
): Promise<AiResult<DecisionAnswers>> {
  const started = Date.now();
  const offline = (source: "mock" | "fallback", attempts: AttemptLog[], reason?: string): AiResult<DecisionAnswers> => {
    if (reason) console.warn(`[gemini] decide ${opts.task} → fixture fallback: ${reason}`);
    return {
      data: decisionFixture(opts.task, questions),
      source,
      model: null,
      latencyMs: Date.now() - started,
      cached: false,
      attempts,
      ...(reason ? { fallbackReason: reason } : {}),
    };
  };

  if (aiMode() !== "live") return offline("mock", []);

  const model = process.env.MODEL_DECISION;
  if (!model) return offline("fallback", [], "MODEL_DECISION kosong");
  const client = getClient();
  if (!client) return offline("fallback", [], "GEMINI_API_KEY kosong");

  const key = cacheKey(["decide", model, JSON.stringify(questions), input]);
  const hit = cache.get(key);
  if (hit) {
    return { data: hit.data as DecisionAnswers, source: "live", model, latencyMs: Date.now() - started, cached: true, attempts: [] };
  }

  const deadline = started + (opts.budgetMs ?? 20_000);
  const attempts: AttemptLog[] = [];
  const maxRetries = singleShot() ? 0 : MAX_RETRIES;
  for (let attempt = 1; attempt <= 1 + maxRetries; attempt++) {
    const left = deadline - Date.now();
    if (left < MIN_ATTEMPT_MS) break;
    const t0 = Date.now();
    try {
      const res = await client.decisions.create(
        { model, input, questions } as Parameters<Client["decisions"]["create"]>[0],
        { retries: { strategy: "none" }, timeout_ms: left },
      );
      const parsed = DecisionAnswers.safeParse({ answers: res.answers ?? {} });
      if (!parsed.success) throw new OutputError("jawaban Decisions tidak sesuai schema");
      const missing = Object.keys(questions).filter((k) => !(k in parsed.data.answers));
      if (missing.length) throw new OutputError(`jawaban hilang: ${missing.join(",")}`);
      const ok: AttemptLog = { model, attempt, ok: true, ms: Date.now() - t0 };
      attempts.push(ok);
      log(`decide:${opts.task}`, ok);
      cacheSet(key, { data: parsed.data, model });
      return { data: parsed.data, source: "live", model, latencyMs: Date.now() - started, cached: false, attempts };
    } catch (err) {
      const info = err instanceof OutputError ? { status: err.status, retryable: false, message: err.message } : classify(err);
      const fail: AttemptLog = { model, attempt, ok: false, ms: Date.now() - t0, status: info.status, error: info.message };
      attempts.push(fail);
      log(`decide:${opts.task}`, fail);
      if (!info.retryable) break;
      await sleep(Math.min(1000 * attempt, Math.max(0, deadline - Date.now() - MIN_ATTEMPT_MS)));
    }
  }
  return offline("fallback", attempts, "Decisions API gagal");
}

// ---------------------------------------------------------------------------
// searchGrounded (Interactions API + google_search tool; S11 stretch)
// ---------------------------------------------------------------------------
function extractCitations(steps: readonly { type?: string; content?: unknown[] }[] | undefined): {
  searched: boolean;
  citations: GroundedCitation[];
} {
  const list = steps ?? [];
  const searched = list.some((s) => s.type === "google_search_call");
  const seen = new Set<string>();
  const citations: GroundedCitation[] = [];
  for (const step of list) {
    if (step.type !== "model_output" || !Array.isArray(step.content)) continue;
    for (const block of step.content as { type?: string; annotations?: unknown[] }[]) {
      if (block.type !== "text" || !Array.isArray(block.annotations)) continue;
      for (const ann of block.annotations as { type?: string; url?: string; title?: string }[]) {
        if (ann.type !== "url_citation" || !ann.url || !ann.url.startsWith("https://") || seen.has(ann.url)) continue;
        seen.add(ann.url);
        let title = ann.title?.trim() || "";
        if (!title) {
          try {
            title = new URL(ann.url).hostname;
          } catch {
            title = "Sumber";
          }
        }
        citations.push({ title, url: ann.url });
      }
    }
  }
  return { searched, citations };
}

export async function searchGrounded(
  prompt: string,
  opts: { system?: string; budgetMs?: number } = {},
): Promise<GroundedResult> {
  const started = Date.now();
  if (aiMode() !== "live") return { ok: false, reason: "mode mock", latencyMs: 0, attempts: [] };

  const model = process.env.MODEL_GROUNDING;
  if (!model) return { ok: false, reason: "MODEL_GROUNDING kosong", latencyMs: 0, attempts: [] };
  const client = getClient();
  if (!client) return { ok: false, reason: "GEMINI_API_KEY kosong", latencyMs: 0, attempts: [] };

  const deadline = started + (opts.budgetMs ?? 25_000);
  const attempts: AttemptLog[] = [];
  const maxRetries = singleShot() ? 0 : MAX_RETRIES;

  for (let attempt = 1; attempt <= 1 + maxRetries; attempt++) {
    const left = deadline - Date.now();
    if (left < MIN_ATTEMPT_MS) break;
    const t0 = Date.now();
    try {
      const interaction = await client.interactions.create(
        {
          model,
          input: prompt,
          ...(opts.system ? { system_instruction: opts.system } : {}),
          tools: [{ type: "google_search" }],
          store: false,
        },
        { retries: { strategy: "none" }, timeout_ms: left },
      );
      if (interaction.status && interaction.status !== "completed") {
        throw new OutputError(`status interaksi: ${interaction.status}`);
      }
      const text = interaction.output_text?.trim();
      if (!text) throw new OutputError("output_text kosong");
      const { searched, citations } = extractCitations(interaction.steps as { type?: string; content?: unknown[] }[] | undefined);
      const ok: AttemptLog = { model, attempt, ok: true, ms: Date.now() - t0 };
      attempts.push(ok);
      log("grounding", ok);
      return {
        ok: true,
        text,
        citations,
        grounded: searched || citations.length > 0,
        model,
        latencyMs: Date.now() - started,
        attempts,
      };
    } catch (err) {
      const info = err instanceof OutputError ? { status: err.status, retryable: false, message: err.message } : classify(err);
      const fail: AttemptLog = { model, attempt, ok: false, ms: Date.now() - t0, status: info.status, error: info.message };
      attempts.push(fail);
      log("grounding", fail);
      if (!info.retryable) break;
      await sleep(Math.min(1000 * attempt, Math.max(0, deadline - Date.now() - MIN_ATTEMPT_MS)));
    }
  }
  return { ok: false, reason: "Google Search grounding gagal", latencyMs: Date.now() - started, attempts };
}

// ---------------------------------------------------------------------------
// Fixture
// ---------------------------------------------------------------------------
function loadFixture<T>(name: FixtureTask, schema: z.ZodType<T>): T {
  const raw = FIXTURES[name];
  if (raw === undefined) throw new Error(`Fixture tidak ada: ${name}`);
  return schema.parse(raw); // fixture rusak = bug developer → biarkan error
}

/**
 * Jawaban Decisions untuk mock/fallback. Ambil dari fixture jika key-nya ada; key lain diisi jawaban
 * netral yang deterministik (supaya fitur tetap jalan untuk pertanyaan apa pun). Tetap ditandai mock/fallback.
 */
function decisionFixture(task: DecisionTask, questions: Record<string, DecisionQuestion>): DecisionAnswers {
  const fromFile = DecisionAnswers.parse(FIXTURES[task]).answers;
  const answers: Record<string, DecisionAnswer> = {};
  for (const [k, q] of Object.entries(questions)) {
    const f = fromFile[k];
    answers[k] = f && f.type === q.type ? f : neutralAnswer(k, q);
  }
  return { answers };
}

function neutralAnswer(key: string, q: DecisionQuestion): DecisionAnswer {
  const h = createHash("sha256").update(key).digest()[0] / 255; // 0..1 deterministik
  if (q.type === "noul") {
    const noul = Number((0.55 + h * 0.35).toFixed(2));
    return { type: "noul", noul, confidence: Math.max(noul, 1 - noul) };
  }
  if (q.type === "choice") {
    const keys = Object.keys(q.criteria).sort();
    const top = keys[Math.floor(h * keys.length) % keys.length];
    const rest = keys.length > 1 ? 0.4 / (keys.length - 1) : 0;
    const probabilities = Object.fromEntries(keys.map((k) => [k, k === top ? (keys.length > 1 ? 0.6 : 1) : rest]));
    return { type: "choice", choice: top, probabilities, confidence: probabilities[top] };
  }
  const n = q.criteria.length;
  const level = Math.min(n - 1, Math.max(0, Math.round((n - 1) * (0.4 + h * 0.4))));
  const probabilities = Object.fromEntries(q.criteria.map((_, i) => [String(i), i === level ? 0.7 : 0.3 / Math.max(1, n - 1)]));
  return { type: "score", score: level, probabilities, confidence: 0.7 };
}

// ---------------------------------------------------------------------------
// Khusus test
// ---------------------------------------------------------------------------
export const __testing = {
  setClientFactory(f: (apiKey: string) => unknown) {
    clientFactory = f as (apiKey: string) => Client;
    cachedClient = null;
  },
  clearCache() {
    cache.clear();
  },
};
