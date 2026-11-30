import { describe, expect, it } from "vitest";
import {
  BUSINESS_CATEGORIES,
  loadMoments,
  loadTrends,
  Moment,
  MomentList,
  momentsBetween,
  Trend,
  TrendList,
} from "./curated";
import momentsRaw from "../data/moments-id.json";
import trendsRaw from "../data/trends.json";

const trends = loadTrends();
const moments = loadMoments();
const byId = (id: string) => {
  const m = moments.find((x) => x.id === id);
  if (!m) throw new Error(`momen ${id} tidak ada`);
  return m;
};

describe("data/trends.json", () => {
  it("valid terhadap skema Zod, 20–30 entri", () => {
    expect(TrendList.safeParse(trendsRaw).success).toBe(true);
    expect(trends.length).toBeGreaterThanOrEqual(20);
    expect(trends.length).toBeLessThanOrEqual(30);
  });

  it("setiap tren punya minimal satu sumber https dan tanggal kurasi", () => {
    for (const t of trends) {
      expect(t.sumber.length).toBeGreaterThan(0);
      for (const s of t.sumber) expect(s.url.startsWith("https://")).toBe(true);
      expect(t.tanggalKurasi).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("tidak ada id ganda dan tidak ada sumber placeholder", () => {
    expect(new Set(trends.map((t) => t.id)).size).toBe(trends.length);
    for (const t of trends) {
      for (const s of t.sumber) expect(s.url).not.toMatch(/example\.|localhost|TODO|xxx/i);
    }
  });

  it("menolak entri yang rusak", () => {
    const ok = trends[0];
    expect(Trend.safeParse({ ...ok, sumber: [] }).success).toBe(false);
    expect(Trend.safeParse({ ...ok, platform: ["myspace"] }).success).toBe(false);
    expect(Trend.safeParse({ ...ok, tanggalKurasi: "2026-02-30" }).success).toBe(false);
    expect(Trend.safeParse({ ...ok, sumber: [{ judul: "x lama", url: "http://a.id/x" }] }).success).toBe(false);
    expect(TrendList.safeParse([ok, ok]).success).toBe(false);
    expect(TrendList.safeParse(trends.slice(0, 5)).success).toBe(false);
  });
});

describe("data/moments-id.json", () => {
  it("valid terhadap skema Zod", () => {
    expect(MomentList.safeParse(momentsRaw).success).toBe(true);
    expect(moments.length).toBeGreaterThanOrEqual(15);
  });

  it("semua momen di Des 2026 – Des 2027, id unik, kategori dari daftar kurasi", () => {
    expect(new Set(moments.map((m) => m.id)).size).toBe(moments.length);
    for (const m of moments) {
      expect(m.tanggalMulai >= "2026-12-01" && m.tanggalSelesai <= "2027-12-31").toBe(true);
      for (const k of m.kategoriCocok) expect(BUSINESS_CATEGORIES).toContain(k);
    }
  });

  it("tanggal resmi cocok dengan SKB 3 Menteri 2027 (Setneg / Kemenko PMK, 15 Sep 2026)", () => {
    expect([byId("imlek-2027").tanggalMulai, byId("imlek-2027").tanggalSelesai]).toEqual(["2027-02-05", "2027-02-06"]);
    expect(byId("nyepi-2027").tanggalMulai).toBe("2027-03-08");
    // Libur 10–11 Maret; cuti bersama 9, 12, 15 Maret.
    expect([byId("idul-fitri-1448").tanggalMulai, byId("idul-fitri-1448").tanggalSelesai]).toEqual([
      "2027-03-09",
      "2027-03-15",
    ]);
    expect([byId("paskah-2027").tanggalMulai, byId("paskah-2027").tanggalSelesai]).toEqual(["2027-03-25", "2027-03-28"]);
    expect([byId("idul-adha-1448").tanggalMulai, byId("idul-adha-1448").tanggalSelesai]).toEqual([
      "2027-05-17",
      "2027-05-18",
    ]);
    expect([byId("waisak-2027").tanggalMulai, byId("waisak-2027").tanggalSelesai]).toEqual(["2027-05-19", "2027-05-20"]);
    expect(byId("hari-lahir-pancasila-2027").tanggalMulai).toBe("2027-06-01");
    expect(byId("tahun-baru-islam-1449").tanggalMulai).toBe("2027-06-06");
    expect(byId("maulid-nabi-2027").tanggalMulai).toBe("2027-08-15");
    expect(byId("kemerdekaan-17-agustus-2027").tanggalSelesai).toBe("2027-08-17");
    expect(byId("natal-2027").tanggalMulai).toBe("2027-12-24");
    expect(byId("natal-2027").tanggalSelesai).toBe("2027-12-26");
    expect(byId("tahun-baru-2027").tanggalSelesai).toBe("2027-01-01");
  });

  it("tanggal Des 2026 cocok dengan SKB 2026 dan jadwal Harbolnas 2026", () => {
    expect([byId("natal-akhir-tahun-2026").tanggalMulai, byId("natal-akhir-tahun-2026").tanggalSelesai]).toEqual([
      "2026-12-24",
      "2026-12-27",
    ]);
    expect([byId("harbolnas-2026").tanggalMulai, byId("harbolnas-2026").tanggalSelesai]).toEqual([
      "2026-12-10",
      "2026-12-16",
    ]);
  });

  it("tanggal hari raya berbasis Hijriah ditandai perkiraan (ditetapkan Menteri Agama)", () => {
    for (const id of ["ramadan-1448", "idul-fitri-1448", "idul-adha-1448"]) {
      expect(byId(id).statusTanggal).toBe("perkiraan");
    }
    expect(byId("ramadan-1448").tanggalMulai).toBe("2027-02-08");
  });

  it("jadwal promo yang belum diumumkan (Harbolnas 2027, tanggal kembar, Black Friday) ditandai perkiraan", () => {
    for (const m of moments.filter((x) => x.jenis === "belanja" && x.tanggalMulai >= "2027-01-01")) {
      expect(m.statusTanggal).toBe("perkiraan");
    }
    expect(byId("harbolnas-2026").statusTanggal).toBe("pasti");
  });

  it("menolak rentang terbalik, di luar jendela, dan id ganda", () => {
    const ok = moments[0];
    expect(Moment.safeParse({ ...ok, tanggalMulai: "2026-12-16", tanggalSelesai: "2026-12-10" }).success).toBe(false);
    expect(Moment.safeParse({ ...ok, tanggalMulai: "2028-01-01", tanggalSelesai: "2028-01-02" }).success).toBe(false);
    expect(Moment.safeParse({ ...ok, tanggalMulai: "2026-11-30", tanggalSelesai: "2026-11-30" }).success).toBe(false);
    expect(Moment.safeParse({ ...ok, tanggalMulai: "2027-13-01", tanggalSelesai: "2027-13-02" }).success).toBe(false);
    expect(MomentList.safeParse([...moments, moments[0]]).success).toBe(false);
  });
});

describe("momentsBetween", () => {
  it("mengembalikan momen yang beririsan dengan rentang, urut tanggalMulai", () => {
    const list = momentsBetween(moments, "2027-03-08", "2027-03-10").map((m) => m.id);
    expect(list).toContain("nyepi-2027");
    expect(list).toContain("ramadan-1448");
    expect(list).toContain("idul-fitri-1448");
    expect(list).not.toContain("imlek-2027");
    const starts = momentsBetween(moments, "2027-01-01", "2027-12-31").map((m) => m.tanggalMulai);
    expect(starts).toEqual([...starts].sort());
  });

  it("rentang tanpa momen menghasilkan array kosong", () => {
    expect(momentsBetween(moments, "2027-09-20", "2027-09-25")).toEqual([]);
  });
});
