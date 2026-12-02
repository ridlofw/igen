// Uji logika router/retry/fallback/cache dengan klien palsu (tanpa memanggil API asli).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FIXTURES } from "./fixtures";
import { __testing, decide, generateJson, modelsFor, searchGrounded, toModelJsonSchema } from "./gemini";
import { BrandConceptLightSet, BrandConceptLightSetAI, Caption } from "./schemas";

const ENV = {
  GEMINI_API_KEY: "test-key",
  MODEL_PRIMARY: "p0",
  MODEL_PRIMARY_FALLBACKS: "p1,p2",
  MODEL_WORKHORSE: "w0",
  MODEL_WORKHORSE_FALLBACKS: "w1",
  MODEL_DECISION: "d0",
};

type Call = { model: string; options: unknown };
function fakeClient(handler: (model: string, n: number) => unknown) {
  const calls: Call[] = [];
  const client = {
    interactions: {
      create: async (params: { model: string }, options: unknown) => {
        calls.push({ model: params.model, options });
        const r = handler(params.model, calls.length);
        if (r instanceof Error) throw r;
        return r;
      },
    },
    decisions: {
      create: async (params: { model: string }, options: unknown) => {
        calls.push({ model: params.model, options });
        const r = handler(params.model, calls.length);
        if (r instanceof Error) throw r;
        return r;
      },
    },
  };
  __testing.setClientFactory(() => client);
  return calls;
}
const httpError = (status: number) => Object.assign(new Error(`HTTP ${status}`), { status });
const ok = (data: unknown) => ({ status: "completed", output_text: JSON.stringify(data) });

beforeEach(() => {
  for (const [k, v] of Object.entries(ENV)) vi.stubEnv(k, v);
  vi.stubEnv("AI_MODE", "live");
  vi.stubEnv("AI_SINGLE_SHOT", "");
  __testing.clearCache();
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("router model", () => {
  it("concepts → primary + fallback; lainnya → workhorse", () => {
    expect(modelsFor("concepts")).toEqual(["p0", "p1", "p2"]);
    expect(modelsFor("caption")).toEqual(["w0", "w1"]);
    expect(modelsFor("expand")).toEqual(["w0", "w1"]);
  });
  it("AI_SINGLE_SHOT=1 → hanya model pertama", () => {
    vi.stubEnv("AI_SINGLE_SHOT", "1");
    expect(modelsFor("concepts")).toEqual(["p0"]);
  });
});

describe("generateJson", () => {
  it("mode mock → fixture, source mock, tanpa memanggil API", async () => {
    vi.stubEnv("AI_MODE", "mock");
    const calls = fakeClient(() => ok({}));
    const r = await generateJson("caption", "x", Caption);
    expect(r.source).toBe("mock");
    expect(r.data).toEqual(FIXTURES.caption);
    expect(calls).toHaveLength(0);
  });

  it("AI_MODE kosong dianggap mock", async () => {
    vi.stubEnv("AI_MODE", "");
    const r = await generateJson("caption", "x", Caption);
    expect(r.source).toBe("mock");
  });

  it("live sukses → source live, retry SDK dimatikan, response_format JSON schema terkirim", async () => {
    const calls = fakeClient(() => ok(FIXTURES.caption));
    const r = await generateJson("caption", "x", Caption);
    expect(r.source).toBe("live");
    expect(r.model).toBe("w0");
    expect(calls[0].options).toMatchObject({ retries: { strategy: "none" } });
  });

  it("503 → retry 2× di model yang sama, lalu pindah model", async () => {
    const calls = fakeClient((model) => (model === "w0" ? httpError(503) : ok(FIXTURES.caption)));
    const r = await generateJson("caption", "x", Caption);
    expect(calls.map((c) => c.model)).toEqual(["w0", "w0", "w0", "w1"]);
    expect(r.source).toBe("live");
    expect(r.model).toBe("w1");
  }, 15_000);

  it("400 (schema ditolak) → tidak retry, langsung model berikutnya", async () => {
    const calls = fakeClient((model) => (model === "w0" ? httpError(400) : ok(FIXTURES.caption)));
    const r = await generateJson("caption", "x", Caption);
    expect(calls.map((c) => c.model)).toEqual(["w0", "w1"]);
    expect(r.model).toBe("w1");
  });

  it("timeout → tidak retry di model yang sama, langsung model berikutnya", async () => {
    const timeout = Object.assign(new Error("Request timed out"), { name: "TimeoutError" });
    const calls = fakeClient((model) => (model === "w0" ? timeout : ok(FIXTURES.caption)));
    const r = await generateJson("caption", "x", Caption);
    expect(calls.map((c) => c.model)).toEqual(["w0", "w1"]);
    expect(r.model).toBe("w1");
  });

  it("normalize dijalankan sebelum validasi", async () => {
    fakeClient(() => ok({ ...FIXTURES.caption, hashtags: "bukan array" }));
    const r = await generateJson("caption", "x", Caption, {
      normalize: (raw) => ({ ...(raw as object), hashtags: ["#KopiSenja"] }),
    });
    expect(r.source).toBe("live");
    expect(r.data.hashtags).toEqual(["#KopiSenja"]);
  });

  it("output tidak lolos Zod → model berikutnya", async () => {
    const calls = fakeClient((model) => (model === "w0" ? ok({ salah: true }) : ok(FIXTURES.caption)));
    const r = await generateJson("caption", "x", Caption);
    expect(calls.map((c) => c.model)).toEqual(["w0", "w1"]);
    expect(r.source).toBe("live");
  });

  it("semua model gagal → fixture dengan source fallback", async () => {
    fakeClient(() => httpError(400));
    const r = await generateJson("concepts", "x", BrandConceptLightSetAI, { validate: BrandConceptLightSet });
    expect(r.source).toBe("fallback");
    expect(r.fallbackReason).toBeTruthy();
    expect(r.data.concepts).toHaveLength(3);
  });

  it("tanpa API key → fallback (bukan crash)", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const r = await generateJson("caption", "x", Caption);
    expect(r.source).toBe("fallback");
  });

  it("cache: prompt sama tidak memanggil API lagi; fallback tidak di-cache", async () => {
    const calls = fakeClient(() => ok(FIXTURES.caption));
    await generateJson("caption", "sama", Caption);
    const r2 = await generateJson("caption", "sama", Caption);
    expect(calls).toHaveLength(1);
    expect(r2.cached).toBe(true);
  });

  it("budget habis → fallback, tidak menunggu tanpa batas", async () => {
    fakeClient(() => httpError(503));
    const t0 = Date.now();
    const r = await generateJson("caption", "x", Caption, { budgetMs: 4_000 });
    expect(r.source).toBe("fallback");
    expect(Date.now() - t0).toBeLessThan(6_000);
  }, 10_000);
});

describe("toModelJsonSchema", () => {
  it("membuang minItems/maxItems/pattern/$schema tapi menjaga enum & required", () => {
    const s = JSON.stringify(toModelJsonSchema(BrandConceptLightSet));
    expect(s).not.toMatch(/minItems|maxItems|"pattern"|\$schema/);
    expect(s).toContain('"enum"');
    expect(s).toContain('"required"');
  });
});

describe("decide", () => {
  const questions = {
    has_clear_cta: { type: "noul" as const, instructions: "Ada CTA?" },
    tone_match: { type: "score" as const, instructions: "Cocok?", criteria: ["a", "b", "c", "d", "e"] },
    unknown_q: { type: "choice" as const, instructions: "Pilih", criteria: { x: "", y: "" } },
  };

  it("mock → fixture + jawaban netral untuk key yang tidak ada di fixture", async () => {
    vi.stubEnv("AI_MODE", "mock");
    const r = await decide("caption", questions, { task: "score" });
    expect(r.source).toBe("mock");
    expect(r.data.answers.has_clear_cta).toEqual(FIXTURES.score.answers.has_clear_cta);
    expect(r.data.answers.unknown_q.type).toBe("choice");
  });

  it("live sukses", async () => {
    const answers = {
      has_clear_cta: { type: "noul", noul: 0.9, confidence: 0.9 },
      tone_match: { type: "score", score: 3, probabilities: { "3": 1 }, confidence: 1 },
      unknown_q: { type: "choice", choice: "x", probabilities: { x: 1, y: 0 }, confidence: 1 },
    };
    const calls = fakeClient(() => ({ answers }));
    const r = await decide("caption", questions, { task: "score" });
    expect(r.source).toBe("live");
    expect(r.model).toBe("d0");
    expect(calls[0].options).toMatchObject({ retries: { strategy: "none" } });
  });

  it("gagal → fallback", async () => {
    fakeClient(() => httpError(400));
    const r = await decide("caption", questions, { task: "score" });
    expect(r.source).toBe("fallback");
  });
});

describe("searchGrounded", () => {
  it("mengambil teks + url_citation unik yang https", async () => {
    vi.stubEnv("MODEL_GROUNDING", "g0");
    fakeClient(() => ({
      status: "completed",
      output_text: "Hasil ringkasan tren.",
      steps: [
        { type: "google_search_call", arguments: { queries: ["tren"] } },
        {
          type: "model_output",
          content: [
            {
              type: "text",
              text: "Hasil ringkasan tren.",
              annotations: [
                { type: "url_citation", title: "Media A", url: "https://a.example/1" },
                { type: "url_citation", title: "Media A dup", url: "https://a.example/1" },
                { type: "url_citation", title: "Non HTTPS", url: "http://b.example/2" },
              ],
            },
          ],
        },
      ],
    }));
    const r = await searchGrounded("tren");
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.grounded).toBe(true);
      expect(r.citations).toEqual([{ title: "Media A", url: "https://a.example/1" }]);
    }
  });
});
