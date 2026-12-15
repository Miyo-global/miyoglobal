import { draftMode } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  (await draftMode()).disable();
  const raw = req.nextUrl.searchParams.get("path") ?? "/";
  const path = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
  const res = NextResponse.redirect(new URL(path, req.url), 307);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
