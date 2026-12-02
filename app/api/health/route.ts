import { connection } from "next/server";

export async function GET() {
  // Baca env saat request (bukan saat build) karena Cache Components aktif.
  await connection();
  const mode = process.env.AI_MODE === "live" ? "live" : "mock";
  return Response.json({ ok: true, mode, passcode: Boolean(process.env.DEMO_PASSCODE) });
}
