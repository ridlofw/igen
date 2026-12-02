// Fixture contoh "Kopi Senja" untuk AI_MODE=mock dan fallback.
// Di-import statis (bukan fs) supaya ikut ter-bundle di Vercel.
import caption from "../data/fixtures/kopi-senja/caption.json";
import concepts from "../data/fixtures/kopi-senja/concepts.json";
import expand from "../data/fixtures/kopi-senja/expand.json";
import headlines from "../data/fixtures/kopi-senja/headlines.json";
import ideas from "../data/fixtures/kopi-senja/ideas.json";
import refine from "../data/fixtures/kopi-senja/refine.json";
import score from "../data/fixtures/kopi-senja/score.json";
import script from "../data/fixtures/kopi-senja/script.json";
import trendsLive from "../data/fixtures/kopi-senja/trends-live.json";
import trendsRank from "../data/fixtures/kopi-senja/trends-rank.json";
import wizard from "../data/fixtures/kopi-senja/wizard.json";

export const FIXTURES = {
  concepts,
  expand,
  refine,
  ideas,
  caption,
  headlines,
  script,
  score,
  "trends-live": trendsLive,
  "trends-rank": trendsRank,
  wizard,
} as const satisfies Record<string, unknown>;

export type FixtureTask = keyof typeof FIXTURES;
