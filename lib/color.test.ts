import { describe, expect, it } from "vitest";
import {
  buildPalette,
  contrastRatio,
  ensureContrast,
  harmonies,
  hexToOklch,
  oklchToHex,
  wcagLevel,
} from "./color";
import { MOOD } from "./schemas";

const HEX = /^#[0-9a-f]{6}$/;

describe("contrastRatio (WCAG 2.1)", () => {
  it("hitam vs putih = 21", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
  });
  it("warna sama = 1", () => {
    expect(contrastRatio("#7a5c3e", "#7a5c3e")).toBeCloseTo(1, 5);
  });
  it("simetris", () => {
    expect(contrastRatio("#336699", "#eeeeee")).toBeCloseTo(contrastRatio("#eeeeee", "#336699"), 10);
  });
  it("level", () => {
    expect(wcagLevel(21)).toBe("AAA");
    expect(wcagLevel(4.5)).toBe("AA");
    expect(wcagLevel(3.2)).toBe("AA-large");
    expect(wcagLevel(1.5)).toBe("fail");
  });
});

describe("hex ↔ oklch", () => {
  it("bolak-balik stabil", () => {
    for (const hex of ["#c0392b", "#2e86de", "#10ac84", "#222222", "#f5f6fa"]) {
      expect(oklchToHex(hexToOklch(hex))).toBe(hex);
    }
  });
});

describe("harmonies", () => {
  it("menghasilkan 3 hex valid, yang pertama = base", () => {
    for (const type of ["analogous", "complementary", "triadic", "split-complementary"] as const) {
      const out = harmonies("#C0392B", type);
      expect(out).toHaveLength(3);
      expect(out[0]).toBe("#c0392b");
      out.forEach((h) => expect(h).toMatch(HEX));
    }
  });
  it("complementary memutar hue ±180°", () => {
    const [base, comp] = harmonies("#2e86de", "complementary");
    const diff = Math.abs(hexToOklch(comp).h - hexToOklch(base).h);
    expect(Math.min(diff, 360 - diff)).toBeGreaterThan(150);
  });
});

describe("ensureContrast", () => {
  const cases: [string, string][] = [
    ["#f1c40f", "#ffffff"], // kuning di atas putih
    ["#bdc3c7", "#ecf0f1"], // abu muda di atas abu muda
    ["#34495e", "#2c3e50"], // gelap di atas gelap
    ["#e67e22", "#7f8c8d"], // bg mid-tone
    ["#ff00ff", "#808080"],
  ];
  it.each(cases)("%s di atas %s lolos ≥ 4.5 setelah dibulatkan ke hex", (fg, bg) => {
    const out = ensureContrast(fg, bg);
    expect(out).toMatch(HEX);
    expect(contrastRatio(out, bg)).toBeGreaterThanOrEqual(4.5);
  });
  it("warna yang sudah lolos tidak diubah", () => {
    expect(ensureContrast("#000000", "#ffffff")).toBe("#000000");
  });
  it("mendukung target AAA (7)", () => {
    expect(contrastRatio(ensureContrast("#3498db", "#ffffff", 7), "#ffffff")).toBeGreaterThanOrEqual(7);
  });
});

describe("buildPalette", () => {
  const bases = ["#6f4e37", "#c0392b", "#2e86de", "#10ac84", "#f1c40f", "#808080", "#000000", "#ffffff"];
  it.each(MOOD.map((m) => [m]))("mood %s: 5 warna valid, primary = base, netral AAA", (mood) => {
    for (const base of bases) {
      const p = buildPalette(base, mood);
      expect(Object.keys(p)).toEqual(["primary", "secondary", "accent", "neutralDark", "neutralLight"]);
      Object.values(p).forEach((h) => expect(h).toMatch(HEX));
      expect(p.primary).toBe(base.toLowerCase());
      expect(contrastRatio(p.neutralDark, p.neutralLight)).toBeGreaterThanOrEqual(7);
    }
  });
  it("deterministik", () => {
    expect(buildPalette("#6f4e37", "Hangat & Rumahan")).toEqual(buildPalette("#6f4e37", "Hangat & Rumahan"));
  });
  it("mood berbeda → secondary/accent berbeda", () => {
    const a = buildPalette("#2e86de", "Minimalis Bersih");
    const b = buildPalette("#2e86de", "Bold & Streetwear");
    expect([a.secondary, a.accent]).not.toEqual([b.secondary, b.accent]);
  });
});
