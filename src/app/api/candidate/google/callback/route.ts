import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { CANDIDATE_COOKIE, atsJson } from "@/server/ats";
import { GOOGLE_STATE_COOKIE, googleEnabled, googleIdentity } from "@/server/google";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function GET(req: NextRequest) {
  const fail = NextResponse.redirect(new URL("/candidate/login?google=failed", req.url));
  fail.cookies.delete({ name: GOOGLE_STATE_COOKIE, path: "/api/candidate/google" });
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state") ?? "";
  const expected = req.cookies.get(GOOGLE_STATE_COOKIE)?.value ?? "";
  if (!googleEnabled() || !code || !expected || !same(state, expected)) return fail;

  const who = await googleIdentity(req.nextUrl.origin, code);
  if (!who) return fail;
  const r = await atsJson<{ session: string; expiresAt: string }>("/api/site/portal/google", { method: "POST", body: { email: who.email, fullName: who.name } });
  if (!r.data?.session) return fail;

  const ok = NextResponse.redirect(new URL("/candidate", req.url));
  ok.cookies.set(CANDIDATE_COOKIE, r.data.session, { httpOnly: true, secure: true, sameSite: "lax", path: "/", expires: new Date(r.data.expiresAt) });
  ok.cookies.delete({ name: GOOGLE_STATE_COOKIE, path: "/api/candidate/google" });
  return ok;
}
