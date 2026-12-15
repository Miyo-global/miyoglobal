import { timingSafeEqual } from "node:crypto";
import { refreshSite } from "@/server/cms";

/** Called by a staging -> production promotion so the target site shows the new content right away. */
export async function POST(req: Request) {
  const secret = process.env.CMS_REVALIDATE_SECRET ?? "";
  const given = req.headers.get("x-cms-secret") ?? "";
  const ok = secret.length >= 24 && given.length === secret.length && timingSafeEqual(Buffer.from(given), Buffer.from(secret));
  if (!ok) return new Response(null, { status: 401 });
  refreshSite();
  return Response.json({ ok: true });
}
