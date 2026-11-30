import { describe, expect, it } from "vitest";
import {
  canAfford,
  canExport,
  canPurchase,
  formatRupiah,
  needsPosterWatermark,
  needsWatermark,
  packsNeeded,
  PLANS,
  purchaseResult,
  TOPUP,
  topUpResult,
} from "./credits";

describe("paket (tabel 5.2)", () => {
  it("harga & kuota sesuai tabel", () => {
    expect(PLANS.gratis).toMatchObject({ price: 0, monthlyCredits: 10, brands: 1 });
    expect(PLANS.brandkit_pro).toMatchObject({ price: 79_000, period: "sekali", monthlyCredits: 10, brands: 1 });
    expect(PLANS.starter).toMatchObject({ price: 49_000, period: "bulan", monthlyCredits: 150, brands: 1 });
    expect(PLANS.pro).toMatchObject({ price: 129_000, period: "bulan", monthlyCredits: 500, brands: 3 });
    expect(TOPUP).toEqual({ price: 20_000, credits: 50 });
  });

  it("watermark: ringkasan PNG hanya Gratis; poster Gratis + Brand Kit Pro", () => {
    expect(needsWatermark("gratis")).toBe(true);
    expect(needsWatermark("brandkit_pro")).toBe(false);
    expect(needsPosterWatermark("gratis")).toBe(true);
    expect(needsPosterWatermark("brandkit_pro")).toBe(true);
    expect(needsPosterWatermark("starter")).toBe(false);
    expect(needsPosterWatermark("pro")).toBe(false);
  });

  it("ekspor berbayar terbuka di semua paket berbayar, tertutup di Gratis", () => {
    expect(canExport("gratis", "pdf")).toBe(false);
    expect(canExport("gratis", "summary_png")).toBe(true);
    for (const p of ["brandkit_pro", "starter", "pro"] as const) expect(canExport(p, "pdf")).toBe(true);
  });
});

describe("pembelian simulasi", () => {
  it("langganan menambah kredit bulanan ke saldo", () => {
    expect(purchaseResult({ plan: "gratis", credits: 0 }, "starter")).toEqual({ plan: "starter", credits: 150 });
    expect(purchaseResult({ plan: "starter", credits: 20 }, "pro")).toEqual({ plan: "pro", credits: 520 });
  });
  it("Brand Kit Pro tidak menambah kredit", () => {
    expect(purchaseResult({ plan: "gratis", credits: 3 }, "brandkit_pro")).toEqual({ plan: "brandkit_pro", credits: 3 });
  });
  it("tidak boleh membeli paket yang sama, lebih rendah, atau Gratis", () => {
    expect(purchaseResult({ plan: "starter", credits: 5 }, "starter")).toBeNull();
    expect(purchaseResult({ plan: "pro", credits: 5 }, "brandkit_pro")).toBeNull();
    expect(canPurchase("starter", "brandkit_pro")).toBe(false);
    expect(canPurchase("pro", "gratis")).toBe(false);
    expect(canPurchase("gratis", "gratis")).toBe(false);
  });
});

describe("top-up & saldo", () => {
  it("top-up menambah 50 kredit per paket", () => {
    expect(topUpResult(0)).toBe(50);
    expect(topUpResult(3, 2)).toBe(103);
    expect(topUpResult(3, -1)).toBe(3);
  });
  it("paket minimal untuk kebutuhan kredit", () => {
    expect(packsNeeded(0, 1)).toBe(1);
    expect(packsNeeded(0, 51)).toBe(2);
    expect(packsNeeded(40, 2)).toBe(1);
  });
  it("canAfford & format rupiah", () => {
    expect(canAfford(1, 2)).toBe(false);
    expect(canAfford(2, 2)).toBe(true);
    expect(formatRupiah(79000)).toBe("Rp79.000");
    expect(formatRupiah(129000)).toBe("Rp129.000");
    expect(formatRupiah(0)).toBe("Rp0");
  });
});
