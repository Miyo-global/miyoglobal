import { NextResponse, type NextRequest } from "next/server";

// Starts Google OAuth (authorization code flow). Keys come from env only:
// GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET. Without them we fall back to the demo log-in.
export function GET(req: NextRequest) {
  const id = process.env.GOOGLE_CLIENT_ID;
  const sp = req.nextUrl.searchParams;
  const as = sp.get("as") === "company" ? "recruiter" : sp.get("as") === "admin" ? "admin" : "candidate";
  const back = new URL(as === "admin" ? "/admin/login" : "/auth/log-in", req.url);
  if (!id || !process.env.GOOGLE_CLIENT_SECRET) {
    back.searchParams.set("google", "off");
    return NextResponse.redirect(back);
  }
  const next = sp.get("next") ?? "";
  const state = crypto.randomUUID();
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: id,
    redirect_uri: new URL("/auth/google/callback", req.url).toString(),
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  }).toString();
  const res = NextResponse.redirect(url);
  res.cookies.set("miyo_g", JSON.stringify({ state, as, next: next.startsWith("/") && !next.startsWith("//") ? next : "" }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/auth/google",
    maxAge: 600,
  });
  return res;
}
