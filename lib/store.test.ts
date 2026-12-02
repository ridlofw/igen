// @vitest-environment node
import { describe, expect, it } from "vitest";
import { assembleBrandKit } from "./brand";
import { FIXTURES } from "./fixtures";
import { BrandConceptLightSet, BrandKitAIStrict, WizardAnswers } from "./schemas";
import { emptyDraft, exampleDraft } from "./wizard";
import { FREE_CREDITS, mergeDraft, mergePersisted, useRupaStore, type RupaStore } from "./store";

describe("mergeDraft — localStorage lama/rusak tidak boleh membuat wizard crash", () => {
  it("draf kosong {} → draf awal lengkap", () => {
    expect(mergeDraft({})).toEqual(emptyDraft());
  });
  it("bukan objek → draf awal", () => {
    for (const bad of [null, undefined, "x", 5, [], true]) expect(mergeDraft(bad)).toEqual(emptyDraft());
  });
  it("draf lengkap dipertahankan", () => {
    const d = exampleDraft();
    expect(mergeDraft(d)).toEqual(d);
  });
  it("field hilang diisi nilai awal, field salah tipe dibuang", () => {
    const m = mergeDraft({ businessName: "Warung A", mainProduct: 123, personality: "ramah", audience: { ages: ["dewasa_muda"] } });
    expect(m.businessName).toBe("Warung A");
    expect(m.mainProduct).toBe("");
    expect(m.personality).toEqual([]);
    expect(m.audience.ages).toEqual(["dewasa_muda"]);
    expect(m.audience.segments).toEqual([]);
    expect(m.audience.gender).toBeNull();
  });
  it("field null boleh berisi string (pilihan tersimpan)", () => {
    const m = mergeDraft({ mood: "hangat_rumahan", baseColorHex: "#112233" });
    expect(m.mood).toBe("hangat_rumahan");
    expect(m.baseColorHex).toBe("#112233");
  });
});

describe("mergePersisted", () => {
  const base = {
    demoUser: null,
    brands: {},
    activeBrandId: null,
    credits: FREE_CREDITS,
    plan: "gratis",
    wizardDraft: emptyDraft(),
    wizardStep: 0,
    concepts: null,
  } as unknown as RupaStore;

  it("concepts rusak / kosong dibuang agar /concepts tidak crash", () => {
    const m = mergePersisted({ concepts: { foo: "bar" }, credits: -5, plan: "unknown", wizardStep: 2 }, base);
    expect(m.demoUser).toBeNull();
    expect(m.concepts).toBeNull();
    expect(m.credits).toBe(0);
    expect(m.plan).toBe("gratis");
    expect(m.wizardStep).toBe(2);
  });

  it("demoUser valid dipertahankan, demoUser rusak dibuang", () => {
    const ok = mergePersisted({ demoUser: { name: "Kopi Senja", loggedInAt: "2026-12-01T00:00:00.000Z" } }, base);
    expect(ok.demoUser).toEqual({ name: "Kopi Senja", loggedInAt: "2026-12-01T00:00:00.000Z" });
    const bad = mergePersisted({ demoUser: { name: "", loggedInAt: 123 } }, base);
    expect(bad.demoUser).toBeNull();
  });
});

describe("demo auth & manajemen brand di store", () => {
  const answers = WizardAnswers.parse(FIXTURES.wizard);
  const concept = BrandConceptLightSet.parse(FIXTURES.concepts).concepts[0];
  const kit = assembleBrandKit(BrandKitAIStrict.parse(FIXTURES.expand), concept, null);

  it("demoLogin / demoLogout menjaga Brand Kit tetap tersimpan dan deleteBrand memindahkan activeBrandId", () => {
    useRupaStore.setState({ demoUser: null, brands: {}, activeBrandId: null });
    useRupaStore.getState().demoLogin("Sari");
    expect(useRupaStore.getState().demoUser?.name).toBe("Sari");

    const id1 = useRupaStore.getState().addBrand({ answers, concept, kit, source: "mock" });
    const id2 = useRupaStore.getState().addBrand({
      answers: { ...answers, businessName: "Teh Sore" },
      concept,
      kit,
      source: "mock",
    });
    expect(useRupaStore.getState().activeBrandId).toBe(id2);

    useRupaStore.getState().demoLogout();
    expect(useRupaStore.getState().demoUser).toBeNull();
    expect(Object.keys(useRupaStore.getState().brands)).toHaveLength(2);

    useRupaStore.getState().deleteBrand(id2);
    expect(useRupaStore.getState().brands[id2]).toBeUndefined();
    expect(useRupaStore.getState().activeBrandId).toBe(id1);

    useRupaStore.getState().deleteBrand(id1);
    expect(useRupaStore.getState().activeBrandId).toBeNull();
  });

  it("addBrand otomatis mengaktifkan sesi demo bila belum login", () => {
    useRupaStore.setState({ demoUser: null, brands: {}, activeBrandId: null });
    useRupaStore.getState().addBrand({ answers, concept, kit, source: "mock" });
    expect(useRupaStore.getState().demoUser?.name).toBe(answers.businessName);
  });
});
