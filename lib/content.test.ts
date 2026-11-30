import { describe, expect, it } from "vitest";
import {
  CAPTION_LENGTH,
  CaptionChecked,
  defaultMoment,
  formatMomentRange,
  fullCaptionText,
  HeadlineVariantsChecked,
  inferCategories,
  normalizeCaptionFor,
  normalizeHashtags,
  normalizeIdeasFor,
  todayISO,
  upcomingMoments,
} from "./content";
import { loadMoments } from "./curated";
import { FIXTURES } from "./fixtures";
import { WizardAnswers } from "./schemas";

const kopi = WizardAnswers.parse(FIXTURES.wizard);

describe("inferCategories (jenis usaha → kategori data kurasi)", () => {
  it("Kopi Senja → kuliner + umum", () => {
    const c = inferCategories(kopi);
    expect(c).toContain("kuliner");
    expect(c.at(-1)).toBe("umum");
  });
  it("fashion, kecantikan, hampers, anak; tidak cocok → hanya umum", () => {
    const base = { businessName: "X", differentiator: "-" };
    expect(inferCategories({ ...base, mainProduct: "Hijab dan gamis syari" })).toContain("fashion");
    expect(inferCategories({ ...base, mainProduct: "Serum wajah dan sunscreen" })).toContain("kecantikan");
    expect(inferCategories({ ...base, mainProduct: "Hampers lebaran" })).toContain("hampers_hadiah");
    expect(inferCategories({ ...base, mainProduct: "Mainan edukasi balita" })).toContain("anak_keluarga");
    expect(inferCategories({ ...base, mainProduct: "Zzz qqq" })).toEqual(["umum"]);
  });
  it("kata pendek hanya cocok utuh (\"es\" bukan awalan kata lain)", () => {
    const c = inferCategories({ businessName: "Toko", differentiator: "-", mainProduct: "Esensial oil" });
    expect(c).not.toContain("kuliner");
  });
});

describe("momen", () => {
  const moments = loadMoments();
  it("default = momen terdekat yang cocok dengan jenis usaha (30 Nov 2026 → Harbolnas)", () => {
    const m = defaultMoment(moments, ["kuliner", "umum"], "2026-11-30");
    expect(m?.id).toBe("harbolnas-2026");
  });
  it("momen yang sudah lewat tidak ikut; momen yang sedang berlangsung ikut", () => {
    const up = upcomingMoments(moments, "2026-12-12");
    expect(up[0].id).toBe("harbolnas-2026"); // 10–16 Des masih berlangsung
    expect(upcomingMoments(moments, "2026-12-17").some((m) => m.id === "harbolnas-2026")).toBe(false);
  });
  it("tanpa momen mendatang → null", () => {
    expect(defaultMoment(moments, ["umum"], "2030-01-01")).toBeNull();
  });
  it("todayISO & formatMomentRange", () => {
    expect(todayISO(new Date(2026, 10, 30))).toBe("2026-11-30");
    expect(formatMomentRange({ tanggalMulai: "2026-12-10", tanggalSelesai: "2026-12-16" })).toBe("10 Des 2026 – 16 Des 2026");
    expect(formatMomentRange({ tanggalMulai: "2026-12-22", tanggalSelesai: "2026-12-22" })).toBe("22 Des 2026");
  });
});

describe("teks caption", () => {
  it("normalizeHashtags: awalan #, spasi dibuang, unik tanpa beda huruf", () => {
    expect(normalizeHashtags(["KopiSenja", "#kopisenja", " ## Ngopi Sore ", "", "#"])).toEqual(["#KopiSenja", "#NgopiSore"]);
  });
  it("fullCaptionText menggabungkan caption, CTA, hashtag", () => {
    expect(fullCaptionText({ caption: "A", cta: "B", hashtags: ["#x", "#y"] })).toBe("A\n\nB\n\n#x #y");
  });
  it("normalizeCaptionFor memaksa platform pilihan & merapikan hashtag", () => {
    const out = normalizeCaptionFor("tiktok")({ platform: "instagram", caption: "c", cta: "d", hashtags: ["a", "#a", "b"] });
    expect(out).toMatchObject({ platform: "tiktok", hashtags: ["#a", "#b"] });
  });
  it("CaptionChecked menolak caption/CTA kosong", () => {
    expect(CaptionChecked.safeParse({ platform: "instagram", caption: " ", cta: "x", hashtags: ["#a"] }).success).toBe(false);
    expect(CaptionChecked.safeParse(FIXTURES.caption).success).toBe(true);
  });
  it("panjang caption punya rentang untuk semua platform", () => {
    for (const p of ["instagram", "tiktok", "shopee", "wa_story"] as const) {
      expect(CAPTION_LENGTH[p].min).toBeLessThan(CAPTION_LENGTH[p].max);
    }
  });
});

describe("headline ≤ 6 kata", () => {
  it("fixture lolos; 7 kata ditolak; kurang dari 3 variasi ditolak", () => {
    expect(HeadlineVariantsChecked.safeParse(FIXTURES.headlines).success).toBe(true);
    const v = (headline: string) => ({ headline, subheadline: "s", cta: "c" });
    const six = "satu dua tiga empat lima enam";
    expect(HeadlineVariantsChecked.safeParse({ variants: [v(six), v(six), v(six)] }).success).toBe(true);
    expect(HeadlineVariantsChecked.safeParse({ variants: [v(`${six} tujuh`), v(six), v(six)] }).success).toBe(false);
    expect(HeadlineVariantsChecked.safeParse({ variants: [v(six), v(six)] }).success).toBe(false);
  });
});

describe("normalizeIdeasFor", () => {
  const names = ["Reels edukasi proses produksi", "Harbolnas 2026 (10–16 Desember)"];
  const idea = (trendOrMoment: string) => ({ title: "t", hook: "h", angle: "a", format: "reels", platform: "tiktok", trendOrMoment, why: "w" });
  it("platform dipaksa; nama tren disamakan dengan nama baku; yang tak dikenal dipertahankan", () => {
    const out = normalizeIdeasFor("instagram", names)({
      ideas: [idea("reels edukasi proses produksi"), idea("Harbolnas 2026"), idea("Tren lain"), idea("")],
    }) as { ideas: { platform: string; trendOrMoment: string }[] };
    expect(out.ideas.map((i) => i.platform)).toEqual(["instagram", "instagram", "instagram", "instagram"]);
    expect(out.ideas.map((i) => i.trendOrMoment)).toEqual([names[0], names[1], "Tren lain", ""]);
  });
  it("memotong ke maksimal 10 ide", () => {
    const out = normalizeIdeasFor("instagram", names)({ ideas: Array.from({ length: 14 }, () => idea("")) }) as { ideas: unknown[] };
    expect(out.ideas).toHaveLength(10);
  });
});
