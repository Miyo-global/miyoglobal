import { NextResponse, type NextRequest } from "next/server";
import { CANDIDATE_COOKIE, atsJson } from "@/server/ats";
import { safeNext } from "@/server/google";

/** The link in the sign-in email: trades its one-time token for a portal session. */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? "";
  const next = safeNext(req.nextUrl.searchParams.get("next"));
  const r = token ? await atsJson<{ session: string; expiresAt: string; isNew?: boolean }>("/api/site/portal/email/verify", { method: "POST", body: { token } }) : null;
  if (!r?.data?.session) return NextResponse.redirect(new URL(`/candidate/login?link=failed${next ? `&next=${encodeURIComponent(next)}` : ""}`, req.url));
  const to = r.data.isNew ? `/candidate/welcome${next ? `?next=${encodeURIComponent(next)}` : ""}` : (next ?? "/candidate");
  const res = NextResponse.redirect(new URL(to, req.url));
  res.cookies.set(CANDIDATE_COOKIE, r.data.session, { httpOnly: true, secure: true, sameSite: "lax", path: "/", expires: new Date(r.data.expiresAt) });
  return res;
}
