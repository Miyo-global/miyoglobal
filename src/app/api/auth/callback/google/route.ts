import { timingSafeEqual } from "node:crypto";
import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse, type NextRequest } from "next/server";
import { CANDIDATE_COOKIE, atsJson } from "@/server/ats";
import { getAuth } from "@/server/auth";
import { GOOGLE_NEXT_COOKIE, GOOGLE_STATE_COOKIE, googleEnabled, googleIdentity, safeNext } from "@/server/google";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** One Google redirect URI serves both flows: the candidate state cookie marks a candidate sign-in; anything else is Studio staff via better-auth. */
export async function GET(req: NextRequest) {
  if (!req.cookies.has(GOOGLE_STATE_COOKIE)) return toNextJsHandler(getAuth()).GET(req);
  const done = (res: NextResponse) => {
    res.cookies.delete({ name: GOOGLE_STATE_COOKIE, path: "/api" });
    res.cookies.delete({ name: GOOGLE_NEXT_COOKIE, path: "/api" });
    return res;
  };
  const next = safeNext(req.cookies.get(GOOGLE_NEXT_COOKIE)?.value);
  const fail = done(NextResponse.redirect(new URL(`/candidate/login?google=failed${next ? `&next=${encodeURIComponent(next)}` : ""}`, req.url)));
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state") ?? "";
  const expected = req.cookies.get(GOOGLE_STATE_COOKIE)?.value ?? "";
  if (!googleEnabled() || !code || !expected || !same(state, expected)) return fail;

  const who = await googleIdentity(req.nextUrl.origin, code);
  if (!who) return fail;
  const r = await atsJson<{ session: string; expiresAt: string; isNew?: boolean }>("/api/site/portal/google", { method: "POST", body: { email: who.email, fullName: who.name } });
  if (!r.data?.session) return fail;

  const to = r.data.isNew ? `/candidate/welcome${next ? `?next=${encodeURIComponent(next)}` : ""}` : (next ?? "/candidate");
  const ok = done(NextResponse.redirect(new URL(to, req.url)));
  ok.cookies.set(CANDIDATE_COOKIE, r.data.session, { httpOnly: true, secure: true, sameSite: "lax", path: "/", expires: new Date(r.data.expiresAt) });
  return ok;
}

export const POST = (req: Request) => toNextJsHandler(getAuth()).POST(req);
