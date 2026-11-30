// POST /api/ideas — Brand Kit + tren teratas + momen terpilih → 6 ide konten (Flash-Lite / workhorse).
// Tren & momen dicari ulang di server dari data kurasi (S6) berdasarkan id; teks dari client tidak dipercaya.
// Body: { brandKit, answers, platform, goal, categories, trendIds, momentId }.
import { aiResponse, readBody } from "@/lib/api-util";
import { formatMomentRange, IdeasRequest, normalizeIdeasFor } from "@/lib/content";
import { loadMoments, loadTrends } from "@/lib/curated";
import { generateJson } from "@/lib/gemini";
import { CONTENT_SYSTEM, ideasPrompt } from "@/lib/prompts";
import { ContentIdeaList, ContentIdeaListStrict } from "@/lib/schemas";

export const maxDuration = 60;

export async function POST(request: Request) {
  const body = await readBody(request, IdeasRequest);
  if (!body.ok) return body.response;
  const { brandKit, answers, platform, goal, trendIds, momentId } = body.data;

  const allTrends = loadTrends();
  const trends = trendIds.map((id) => allTrends.find((t) => t.id === id));
  if (trends.some((t) => !t)) return Response.json({ error: "Ada tren yang tidak dikenal." }, { status: 400 });
  const moment = momentId ? loadMoments().find((m) => m.id === momentId) : null;
  if (momentId && !moment) return Response.json({ error: "Momen tidak dikenal." }, { status: 400 });

  const picked = trends.filter((t): t is NonNullable<typeof t> => !!t);
  const names = [...picked.map((t) => t.nama), ...(moment ? [moment.nama] : [])];
  const result = await generateJson(
    "ideas",
    ideasPrompt(answers, brandKit, {
      platform,
      goal,
      trends: picked.map(({ nama, deskripsi, contohEksekusi }) => ({ nama, deskripsi, contohEksekusi })),
      moment: moment
        ? {
            nama: moment.nama,
            rentang: formatMomentRange(moment),
            status: moment.statusTanggal === "pasti" ? "pasti" : "perkiraan",
            ideAngle: moment.ideAngle,
          }
        : null,
    }),
    ContentIdeaList,
    {
      system: CONTENT_SYSTEM,
      validate: ContentIdeaListStrict,
      normalize: normalizeIdeasFor(platform, names),
      budgetMs: 40_000,
    },
  );
  return aiResponse(result, result.data);
}
