import { NextResponse, type NextRequest } from "next/server";
import { CANDIDATE_COOKIE, cookieOptions, portalEnabled, verifyEmailSignIn } from "@/server/candidates";
import { safeNext } from "@/server/google";

/** The link in the sign-in email: trades its one-time token for a portal session. */
export async function GET(req: NextRequest) {
  if (!portalEnabled()) return new NextResponse(null, { status: 404 });
  const token = req.nextUrl.searchParams.get("token") ?? "";
  const next = safeNext(req.nextUrl.searchParams.get("next"));
  const r = token && token.length <= 100 ? await verifyEmailSignIn({ token }).catch(() => null) : null;
  if (!r || "error" in r) return NextResponse.redirect(new URL(`/candidate/login?link=failed${next ? `&next=${encodeURIComponent(next)}` : ""}`, req.url));
  const to = r.isNew ? `/candidate/welcome${next ? `?next=${encodeURIComponent(next)}` : ""}` : (next ?? "/candidate");
  const res = NextResponse.redirect(new URL(to, req.url));
  res.cookies.set(CANDIDATE_COOKIE, r.token, cookieOptions(r.expiresAt));
  return res;
}
