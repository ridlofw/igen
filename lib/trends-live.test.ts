// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { __testing as routeTesting, POST as liveTrends } from "@/app/api/trends/live/route";
import { __testing as geminiTesting } from "./gemini";
import {
  assembleLiveTrends,
  curatedFallbackTrends,
  DailyTrendCache,
  liveTrendsCacheKey,
  LiveTrendsData,
} from "./trends-live";

const call = (body: unknown) =>
  liveTrends(new Request("http://localhost/api/trends/live", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }));

describe("trends-live helpers", () => {
  it("assembleLiveTrends membuang URL karangan dan hanya memakai kutipan asli", () => {
    const res = assembleLiveTrends(
      {
        trends: [
          { nama: "Tren A", deskripsi: "Deskripsi tren A yang cukup panjang.", contohEksekusi: "Contoh eksekusi A yang jelas.", sourceUrls: ["https://palsu.example/x", "https://valid.example/a"] },
          { nama: "Tren B", deskripsi: "Deskripsi tren B yang cukup panjang.", contohEksekusi: "Contoh eksekusi B yang jelas.", sourceUrls: ["https://tidak-ada.example"] },
        ],
      },
      [
        { title: "Sumber Valid", url: "https://valid.example/a" },
        { title: "HTTP biasa ditolak", url: "http://insecure.example/b" },
      ],
      "2026-12-01",
      true,
    );
    expect(res.grounded).toBe(true);
    expect(res.trends[0].sumber).toEqual([{ judul: "Sumber Valid", url: "https://valid.example/a" }]);
    expect(res.trends[1].sumber).toEqual([{ judul: "Sumber Valid", url: "https://valid.example/a" }]);
  });

  it("curatedFallbackTrends mengembalikan 3 tren kurasi yang valid", () => {
    const res = curatedFallbackTrends("tiktok", ["kuliner", "umum"], "2026-12-01");
    expect(LiveTrendsData.parse(res).trends).toHaveLength(3);
    expect(res.grounded).toBe(false);
  });

  it("cache key sensitif terhadap tanggal dan urutan kategori tidak berpengaruh", () => {
    const k1 = liveTrendsCacheKey("instagram", ["kuliner", "umum"], "2026-12-01");
    const k2 = liveTrendsCacheKey("instagram", ["umum", "kuliner"], "2026-12-01");
    const k3 = liveTrendsCacheKey("instagram", ["kuliner", "umum"], "2026-12-02");
    expect(k1).toBe(k2);
    expect(k1).not.toBe(k3);
  });

  it("DailyTrendCache membatasi jumlah entri", () => {
    const c = new DailyTrendCache<number>(3);
    c.set("a", 1);
    c.set("b", 2);
    c.set("c", 3);
    c.set("d", 4);
    expect(c.get("a")).toBeUndefined();
    expect(c.get("d")).toBe(4);
  });
});

describe("POST /api/trends/live", () => {
  beforeEach(() => {
    routeTesting.clearCache();
    geminiTesting.clearCache();
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("MODEL_GROUNDING", "gemini-2.5-flash-lite");
    vi.stubEnv("MODEL_WORKHORSE", "gemini-3.5-flash-lite");
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("mode mock → data kurasi, source mock, tanpa memanggil API", async () => {
    vi.stubEnv("AI_MODE", "mock");
    const r = await call({ platform: "instagram", categories: ["kuliner", "umum"] });
    expect(r.status).toBe(200);
    const j = await r.json();
    expect(j.source).toBe("mock");
    expect(j.data.grounded).toBe(false);
    expect(LiveTrendsData.parse(j.data).trends).toHaveLength(3);
  });

  it("body salah → 400", async () => {
    vi.stubEnv("AI_MODE", "mock");
    expect((await call("bukan json")).status).toBe(400);
    expect((await call({ platform: "instagram", categories: [] })).status).toBe(400);
  });

  it("mode live → 2 langkah (grounding lalu Flash-Lite JSON) + cache per hari", async () => {
    vi.stubEnv("AI_MODE", "live");
    const calls: { model: string; hasSearch: boolean }[] = [];
    geminiTesting.setClientFactory(() => ({
      interactions: {
        create: async (params: { model: string; tools?: unknown[]; response_format?: unknown }) => {
          const hasSearch = Array.isArray(params.tools) && params.tools.length > 0;
          calls.push({ model: params.model, hasSearch });
          if (hasSearch) {
            return {
              status: "completed",
              output_text: "Tren 1: Video pendek behind the scenes. Tren 2: Review jujur pelanggan.",
              steps: [
                { type: "google_search_call", arguments: { queries: ["tren umkm 2026"] } },
                {
                  type: "model_output",
                  content: [
                    {
                      type: "text",
                      text: "Ringkasan",
                      annotations: [{ type: "url_citation", title: "Contoh Media", url: "https://media.example/tren" }],
                    },
                  ],
                },
              ],
            };
          }
          return {
            status: "completed",
            output_text: JSON.stringify({
              trends: [
                {
                  nama: "Video behind the scenes",
                  deskripsi: "Menunjukkan proses kerja harian yang jujur untuk membangun kepercayaan pembeli.",
                  contohEksekusi: "Rekam proses menyeduh kopi pagi sebelum kedai buka selama 15 detik.",
                  sourceUrls: ["https://media.example/tren"],
                },
                {
                  nama: "Review jujur pelanggan",
                  deskripsi: "Pelanggan baru lebih percaya reaksi asli dibanding promosi satu arah.",
                  contohEksekusi: "Minta pembeli pertama mencicipi varian baru lalu rekam reaksinya.",
                  sourceUrls: ["https://media.example/tren"],
                },
              ],
            }),
          };
        },
      },
      decisions: { create: async () => ({ answers: {} }) },
    }));

    const r1 = await call({ platform: "tiktok", categories: ["kuliner", "umum"] });
    const j1 = await r1.json();
    expect(r1.status).toBe(200);
    expect(j1.source).toBe("live");
    expect(j1.cached).toBe(false);
    expect(j1.data.grounded).toBe(true);
    expect(j1.data.trends[0].sumber[0].url).toBe("https://media.example/tren");
    expect(calls).toEqual([
      { model: "gemini-2.5-flash-lite", hasSearch: true },
      { model: "gemini-3.5-flash-lite", hasSearch: false },
    ]);

    // Panggilan kedua di hari yang sama → cache harian, tidak memanggil Gemini lagi
    const r2 = await call({ platform: "tiktok", categories: ["umum", "kuliner"] });
    const j2 = await r2.json();
    expect(j2.source).toBe("live");
    expect(j2.cached).toBe(true);
    expect(calls).toHaveLength(2);
  });

  it("grounding gagal → fallback ke kurasi tanpa memanggil langkah kedua", async () => {
    vi.stubEnv("AI_MODE", "live");
    vi.stubEnv("AI_SINGLE_SHOT", "1");
    let count = 0;
    geminiTesting.setClientFactory(() => ({
      interactions: {
        create: async () => {
          count += 1;
          throw Object.assign(new Error("HTTP 503"), { status: 503 });
        },
      },
      decisions: { create: async () => ({ answers: {} }) },
    }));

    const r = await call({ platform: "instagram", categories: ["kuliner"] });
    const j = await r.json();
    expect(r.status).toBe(200);
    expect(j.source).toBe("fallback");
    expect(j.data.grounded).toBe(false);
    expect(count).toBe(1);
  });
});
