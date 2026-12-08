import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { GOOGLE_NEXT_COOKIE, GOOGLE_STATE_COOKIE, googleAuthUrl, googleEnabled, safeNext } from "@/server/google";

export async function GET(req: NextRequest) {
  if (!googleEnabled()) return NextResponse.redirect(new URL("/candidate/login", req.url));
  const state = randomBytes(24).toString("base64url");
  const res = NextResponse.redirect(googleAuthUrl(req.nextUrl.origin, state));
  const opts = { httpOnly: true, secure: true, sameSite: "lax", path: "/api", maxAge: 600 } as const;
  res.cookies.set(GOOGLE_STATE_COOKIE, state, opts);
  const next = safeNext(req.nextUrl.searchParams.get("next"));
  if (next) res.cookies.set(GOOGLE_NEXT_COOKIE, next, opts);
  else res.cookies.delete({ name: GOOGLE_NEXT_COOKIE, path: "/api" });
  return res;
}
