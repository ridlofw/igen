// RUPA — Naskah Video (S9): skema request, validasi ketat, normalisasi, linimasa, cek aturan, dan ekspor .md.
// Kode MURNI (tanpa "server-only", tanpa DOM) supaya dipakai route, halaman, dan diuji di Node.
// AI hanya menyarankan isi; angka waktu, cek aturan, dan format file dihitung/dibuat oleh kode.
import { z } from "zod";
import {
  GOALS,
  GOAL_INFO,
  IdeaBrief,
  PLATFORM_LABEL,
  normalizeHashtags,
  wordCount,
  type Platform,
} from "./content";
import { slugify } from "./export";
import { findForbidden, hasBrandHashtag } from "./score";
import {
  AUDIO_GENRES,
  AUDIO_MOODS,
  AUDIO_TEMPOS,
  BrandKit,
  PLATFORMS,
  VideoAudio,
  VideoScene,
  VideoScript,
  WizardAnswers,
} from "./schemas";

// ---------------------------------------------------------------------------
// Aturan naskah (Bagian 8 · S9)
// ---------------------------------------------------------------------------
export const SCRIPT_MIN_SEC = 15;
export const SCRIPT_MAX_SEC = 30;
/** Hook = 3 detik pertama: adegan 1 tidak boleh lebih panjang dari ini. */
export const HOOK_MAX_SEC = 3;
export const HOOK_MAX_WORDS = 12;
export const MIN_SCENES = 3;
export const MAX_SCENES = 6;
export const MAX_SCENE_SEC = 12;
export const ON_SCREEN_MAX_WORDS = 8;
/** Perkiraan kecepatan bicara santai (kata per detik) — HEURISTIK RUPA untuk cek "voice over muat di durasi". */
export const SPEECH_WORDS_PER_SEC = 3;

// ---------------------------------------------------------------------------
// Label saran audio (daftar kurasi → bahasa awam). Hanya jenis/suasana, TIDAK ADA judul lagu.
// ---------------------------------------------------------------------------
export const AUDIO_GENRE_LABEL: Record<(typeof AUDIO_GENRES)[number], string> = {
  akustik: "Akustik (gitar / ukulele)",
  lofi: "Lo-fi santai",
  pop_ceria: "Pop ceria",
  elektronik_santai: "Elektronik santai",
  piano_instrumental: "Piano instrumental",
  jazz_santai: "Jazz santai",
  gamelan_modern: "Gamelan modern",
  hiphop_beat: "Beat hip-hop",
  suara_asli: "Tanpa musik (suara asli & voice over)",
};
export const AUDIO_MOOD_LABEL: Record<(typeof AUDIO_MOODS)[number], string> = {
  hangat: "hangat",
  ceria: "ceria",
  tenang: "tenang",
  semangat: "semangat",
  elegan: "elegan",
  nostalgia: "nostalgia",
};
export const AUDIO_TEMPO_LABEL: Record<(typeof AUDIO_TEMPOS)[number], string> = {
  pelan: "tempo pelan",
  sedang: "tempo sedang",
  cepat: "tempo cepat",
};

/** "Akustik (gitar / ukulele) · suasana hangat · tempo pelan" */
export function audioLabel(a: VideoAudio): string {
  return `${AUDIO_GENRE_LABEL[a.genre]} · suasana ${AUDIO_MOOD_LABEL[a.mood]} · ${AUDIO_TEMPO_LABEL[a.tempo]}`;
}

/** Cara menemukan audio yang aman dipakai. Jenis & suasana saja; pencarian lagunya dilakukan pengguna di aplikasi. */
export const AUDIO_TIP =
  "IGEN hanya menyarankan jenis dan suasana audio, bukan judul lagu. Cari audio yang cocok di aplikasi " +
  "(untuk akun bisnis, pilih audio yang berlabel bebas hak cipta / pustaka musik bisnis) supaya videomu tidak disenyapkan.";

// ---------------------------------------------------------------------------
// Skema request
// ---------------------------------------------------------------------------
export const ScriptRequest = z.object({
  brandKit: BrandKit,
  answers: WizardAnswers,
  platform: z.enum(PLATFORMS),
  goal: z.enum(GOALS),
  idea: IdeaBrief.nullable(),
  /** Topik bebas dari pemilik usaha (boleh kosong bila memakai ide). */
  brief: z.string().trim().max(300),
});
export type ScriptRequest = z.infer<typeof ScriptRequest>;

// ---------------------------------------------------------------------------
// Validasi ketat hasil model (struktur & durasi). Aturan yang bergantung pada brand (kata terlarang, dst.)
// TIDAK ditolak di sini: dihitung di checkScript() dan ditampilkan ke pengguna (pola yang sama dengan skor S7).
// ---------------------------------------------------------------------------
const Scene = VideoScene.extend({
  order: z.number().int().min(1),
  durationSec: z.number().int().min(1).max(MAX_SCENE_SEC),
  visual: z.string().trim().min(1),
  voiceOver: z.string().trim(),
  onScreenText: z.string().trim().refine((t) => wordCount(t) <= ON_SCREEN_MAX_WORDS, `Teks layar maksimal ${ON_SCREEN_MAX_WORDS} kata`),
});

export const VideoScriptChecked = VideoScript.extend({
  title: z.string().trim().min(1),
  hook: z.string().trim().min(1).refine((h) => wordCount(h) <= HOOK_MAX_WORDS, `Hook maksimal ${HOOK_MAX_WORDS} kata`),
  scenes: z.array(Scene).min(MIN_SCENES).max(MAX_SCENES),
  cta: z.string().trim().min(1),
  caption: z.string().trim().min(1),
  hashtags: z.array(z.string().min(2)).min(1).max(10),
}).superRefine((s, ctx) => {
  const sum = s.scenes.reduce((n, sc) => n + sc.durationSec, 0);
  if (sum < SCRIPT_MIN_SEC || sum > SCRIPT_MAX_SEC) {
    ctx.addIssue({ code: "custom", path: ["scenes"], message: `Total durasi ${sum} detik, harus ${SCRIPT_MIN_SEC}–${SCRIPT_MAX_SEC}` });
  }
  if (s.totalDurationSec !== sum) {
    ctx.addIssue({ code: "custom", path: ["totalDurationSec"], message: "totalDurationSec harus sama dengan jumlah durasi adegan" });
  }
  if (s.scenes[0] && s.scenes[0].durationSec > HOOK_MAX_SEC) {
    ctx.addIssue({ code: "custom", path: ["scenes", 0, "durationSec"], message: `Adegan 1 (hook) maksimal ${HOOK_MAX_SEC} detik` });
  }
  s.scenes.forEach((sc, i) => {
    if (sc.order !== i + 1) ctx.addIssue({ code: "custom", path: ["scenes", i, "order"], message: "Nomor adegan harus berurutan dari 1" });
  });
});

/**
 * Rapikan naskah dari model SEBELUM validasi: platform dipaksa sesuai pilihan pengguna, nomor adegan diurutkan
 * ulang, durasi dibulatkan, total dihitung ulang dari adegan, hashtag dirapikan, adegan berlebih dibuang.
 * Model sering keliru berhitung; yang menjadi patokan adalah jumlah durasi adegan, bukan angka total dari model.
 */
export function normalizeScriptFor(platform: Platform) {
  return (raw: unknown): unknown => {
    if (!raw || typeof raw !== "object") return raw;
    const r = raw as Record<string, unknown>;
    const scenes = Array.isArray(r.scenes)
      ? r.scenes.slice(0, MAX_SCENES).map((sc, i) => {
          if (!sc || typeof sc !== "object") return sc;
          const s = sc as Record<string, unknown>;
          return { ...s, order: i + 1, durationSec: typeof s.durationSec === "number" ? Math.round(s.durationSec) : s.durationSec };
        })
      : r.scenes;
    const total = Array.isArray(scenes)
      ? scenes.reduce<number>((n, sc) => n + (sc && typeof (sc as { durationSec?: unknown }).durationSec === "number" ? (sc as { durationSec: number }).durationSec : 0), 0)
      : r.totalDurationSec;
    return {
      ...r,
      platform,
      scenes,
      totalDurationSec: total,
      hashtags: Array.isArray(r.hashtags) ? normalizeHashtags(r.hashtags.map(String)).slice(0, 10) : r.hashtags,
    };
  };
}

// ---------------------------------------------------------------------------
// Linimasa: waktu mulai–selesai tiap adegan dihitung KODE dari durasi (bukan angka karangan model)
// ---------------------------------------------------------------------------
export type SceneTime = { start: number; end: number };

export function sceneTimeline(scenes: readonly { durationSec: number }[]): SceneTime[] {
  let t = 0;
  return scenes.map((s) => {
    const start = t;
    t += s.durationSec;
    return { start, end: t };
  });
}

export const formatRange = (t: SceneTime) => `${t.start}–${t.end} dtk`;

// ---------------------------------------------------------------------------
// Cek aturan (kode): ditampilkan di halaman sebagai daftar centang
// ---------------------------------------------------------------------------
export type ScriptCheck = { key: string; label: string; ok: boolean; note: string };

export function scriptText(s: VideoScript): string {
  return [
    s.title,
    s.hook,
    s.cta,
    s.caption,
    ...s.scenes.flatMap((sc) => [sc.visual, sc.voiceOver, sc.onScreenText]),
  ].join("\n");
}

export function checkScript(script: VideoScript, kit: Pick<BrandKit, "verbal">): ScriptCheck[] {
  const total = script.scenes.reduce((n, sc) => n + sc.durationSec, 0);
  const first = script.scenes[0];
  const hookWords = wordCount(script.hook);
  const forbidden = findForbidden(scriptText(script), kit.verbal.wordsToAvoid);
  const tooLong = script.scenes
    .map((sc, i) => ({ no: i + 1, words: wordCount(sc.voiceOver), max: Math.floor(sc.durationSec * SPEECH_WORDS_PER_SEC) }))
    .filter((x) => x.words > x.max);
  const brandTag = kit.verbal.hashtags[0] ?? "";
  const tags = script.hashtags.join(" ");

  return [
    {
      key: "duration",
      label: `Durasi ${SCRIPT_MIN_SEC}–${SCRIPT_MAX_SEC} detik`,
      ok: total >= SCRIPT_MIN_SEC && total <= SCRIPT_MAX_SEC,
      note: `Total ${total} detik dari ${script.scenes.length} adegan.`,
    },
    {
      key: "hook",
      label: "Hook di 3 detik pertama",
      ok: !!first && first.durationSec <= HOOK_MAX_SEC && hookWords <= HOOK_MAX_WORDS,
      note: first ? `Adegan 1 berdurasi ${first.durationSec} detik; hook ${hookWords} kata.` : "Belum ada adegan.",
    },
    {
      key: "voiceover_fit",
      label: "Voice over muat di durasi adegan",
      ok: tooLong.length === 0,
      note: tooLong.length
        ? `Terlalu panjang untuk dibaca santai: ${tooLong.map((x) => `adegan ${x.no} (${x.words} kata, maks ±${x.max})`).join(", ")}. Persingkat atau bacakan lebih cepat.`
        : `Semua adegan cukup singkat (perkiraan ${SPEECH_WORDS_PER_SEC} kata per detik).`,
    },
    {
      key: "forbidden_words",
      label: "Tidak memakai kata yang dihindari brand",
      ok: forbidden.length === 0,
      note: forbidden.length ? `Ditemukan: ${forbidden.map((w) => `“${w}”`).join(", ")}. Ganti saat merekam.` : "Tidak ada kata terlarang.",
    },
    {
      key: "brand_hashtag",
      label: "Ada hashtag brand",
      ok: !!brandTag && hasBrandHashtag(tags, brandTag),
      note: brandTag ? (hasBrandHashtag(tags, brandTag) ? `${brandTag} ada.` : `Tambahkan ${brandTag}.`) : "Brand belum punya hashtag.",
    },
  ];
}

// ---------------------------------------------------------------------------
// Ekspor .md
// ---------------------------------------------------------------------------
/** Sel tabel Markdown: baris baru → spasi, "|" di-escape supaya tabel tidak pecah. */
export function mdCell(s: string): string {
  return s.replace(/\r?\n+/g, " ").replace(/\|/g, "\\|").trim();
}

export function scriptFilename(brandName: string): string {
  return `${slugify(brandName)}-naskah-video.md`;
}

export function toScriptMarkdown(script: VideoScript, opts: { brandName: string; goal?: (typeof GOALS)[number] }): string {
  const timeline = sceneTimeline(script.scenes);
  const rows = script.scenes.map(
    (sc, i) =>
      `| ${i + 1} | ${timeline[i].start}–${timeline[i].end} | ${mdCell(sc.visual)} | ${mdCell(sc.onScreenText) || "—"} | ${mdCell(sc.voiceOver) || "—"} |`,
  );
  const total = timeline.at(-1)?.end ?? 0;
  return [
    `# Naskah Video — ${script.title}`,
    "",
    `- **Brand:** ${opts.brandName}`,
    `- **Platform:** ${PLATFORM_LABEL[script.platform]} (video vertikal 9:16)`,
    `- **Durasi:** ${total} detik`,
    ...(opts.goal ? [`- **Tujuan:** ${GOAL_INFO[opts.goal].label}`] : []),
    "",
    "## Hook (detik 0–3)",
    "",
    `> ${script.hook}`,
    "",
    "## Storyboard",
    "",
    "| No | Detik | Shot | Teks layar | Voice over |",
    "|---|---|---|---|---|",
    ...rows,
    "",
    "## Ajakan (CTA)",
    "",
    script.cta,
    "",
    "## Saran audio",
    "",
    `${audioLabel(script.audio)}`,
    "",
    `_${AUDIO_TIP}_`,
    "",
    "## Caption",
    "",
    script.caption,
    "",
    script.hashtags.join(" "),
    "",
  ].join("\n");
}

// ---------------------------------------------------------------------------
// Naskah terakhir disimpan di localStorage (kunci terpisah, bentuk state Zustand tidak berubah) supaya naskah yang
// sudah memotong kredit tidak hilang saat halaman dimuat ulang. Satu naskah per brand terakhir dibuat.
// ---------------------------------------------------------------------------
export const LAST_SCRIPT_KEY = "igen-last-script";
const LEGACY_SCRIPT_KEY = "rupa-last-script";

export type SavedScript = {
  brandId: string;
  savedAt: string;
  source: "live" | "mock" | "fallback";
  goal: (typeof GOALS)[number];
  script: VideoScript;
};

export function saveLastScript(value: SavedScript): void {
  try {
    localStorage.setItem(LAST_SCRIPT_KEY, JSON.stringify(value));
  } catch {
    // Penyimpanan penuh/diblokir: naskah tetap tampil di halaman.
  }
}

export function loadLastScript(brandId: string): SavedScript | null {
  try {
    const raw = localStorage.getItem(LAST_SCRIPT_KEY) ?? localStorage.getItem(LEGACY_SCRIPT_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as SavedScript;
    if (v?.brandId !== brandId || !["live", "mock", "fallback"].includes(v.source) || !(GOALS as readonly string[]).includes(v.goal)) return null;
    const script = VideoScript.safeParse(v.script);
    return script.success ? { ...v, script: script.data } : null;
  } catch {
    return null;
  }
}
