import { draftMode } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { verifyPreviewToken } from "@/server/cms";

/** Opened from Studio: turns on draft mode on the public host so pages show unpublished Site content. */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? "";
  const raw = req.nextUrl.searchParams.get("path") ?? "/";
  const path = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
  if (!verifyPreviewToken(token)) return new NextResponse("This preview link has expired. Open the preview again from Studio.", { status: 401 });
  (await draftMode()).enable();
  const res = NextResponse.redirect(new URL(path, req.url), 307);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
