import { connection } from "next/server";

export async function GET() {
  // Baca env saat request (bukan saat build) karena Cache Components aktif.
  await connection();
  return Response.json({ ok: true, mode: process.env.AI_MODE });
}
