import { NextResponse, type NextRequest } from "next/server";
import { demoAccounts, type Role } from "@/data/fixtures";
import { COOKIE } from "@/lib/session";

// Admin via Google only for verified staff addresses.
const STAFF_DOMAIN = "@miyoglobal.com";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  let saved: { state?: string; as?: Role; next?: string } = {};
  try {
    saved = JSON.parse(req.cookies.get("miyo_g")?.value ?? "{}");
  } catch {}
  const as: Role = saved.as === "recruiter" || saved.as === "admin" ? saved.as : "candidate";
  const fail = (reason: string) => {
    const url = new URL(as === "admin" ? "/admin/login" : "/auth/log-in", req.url);
    url.searchParams.set("google", reason);
    const res = NextResponse.redirect(url);
    res.cookies.delete({ name: "miyo_g", path: "/auth/google" });
    return res;
  };

  const code = sp.get("code");
  if (!code || !saved.state || sp.get("state") !== saved.state) return fail("denied");

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      redirect_uri: new URL("/auth/google/callback", req.url).toString(),
      grant_type: "authorization_code",
    }),
    cache: "no-store",
  });
  if (!tokenRes.ok) return fail("error");
  const { access_token } = (await tokenRes.json()) as { access_token?: string };

  const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${access_token}` },
    cache: "no-store",
  });
  if (!infoRes.ok) return fail("error");
  const info = (await infoRes.json()) as { email?: string; email_verified?: boolean };
  if (!info.email || !info.email_verified) return fail("unverified");
  if (as === "admin" && !info.email.toLowerCase().endsWith(STAFF_DOMAIN)) return fail("staff");

  // ponytail: Google proves identity only; the session is still the demo role cookie over fixture data.
  const prefix = as === "admin" ? "/admin" : as === "candidate" ? "/c" : "/r";
  const dest = saved.next?.startsWith(prefix) ? saved.next : demoAccounts[as].home;
  const res = NextResponse.redirect(new URL(dest, req.url));
  res.cookies.set(COOKIE, as, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 8 });
  res.cookies.delete({ name: "miyo_g", path: "/auth/google" });
  return res;
}
