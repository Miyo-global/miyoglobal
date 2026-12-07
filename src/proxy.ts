import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { parseBlogPath } from "@/lib/blog-path";
import { ADMIN_HOST, normalizeHost } from "@/lib/hosts";
import { STATIC_PAGES } from "@/lib/pages";
import { db } from "@/server/db";
import { redirects } from "@/server/db/schema";
import { blogTargetExists } from "@/server/services/public";
import { getBoard } from "@/server/job-board";
import { isRealRefSlug, JOB_SLUG_PATH } from "@/app/(site)/jobs/_components/slugs";

const adminOnly = /^\/(studio|api\/auth)(\/|$)/;
const shared = /^\/(_next|media\/|images\/|favicon\.(svg|ico)|apple-touch-icon\.png|icon-\d+\.png|manifest\.webmanifest)/;
const postPath = /^\/blog\/(?!search$)[a-z0-9-]+$/;

const PUBLIC_HOST = "www.miyoglobal.com";
// A path nothing can match (underscore folders are never routes), so the platform's own 404 handling answers it.
// Not "/_not-found": on Vercel that is a real prerendered page served with status 200, which made every unknown blog URL a soft 404.
const NOT_FOUND_PATH = "/_blog-404";
const pagePaths = new Set(STATIC_PAGES.map((p) => p.path));

function notFound() {
  return new NextResponse(null, { status: 404 });
}

function noindex<T extends NextResponse>(res: T, value = "noindex, nofollow"): T {
  res.headers.set("X-Robots-Tag", value);
  return res;
}

// The board's slugs, kept per server instance for a few minutes so role URLs cost one sheet read, not one per request.
let boardSlugs: { at: number; ttl: number; data: Promise<{ live: boolean; slugs: Set<string> }> } | null = null;
function jobSlugs() {
  if (!boardSlugs || Date.now() - boardSlugs.at > boardSlugs.ttl) {
    const entry = {
      at: Date.now(),
      ttl: 300_000,
      data: getBoard().then((b) => {
        if (!b.live) entry.ttl = 60_000;
        return { live: b.live, slugs: new Set(b.jobs.map((j) => j.slug)) };
      }),
    };
    entry.data.catch(() => (boardSlugs = null));
    boardSlugs = entry;
  }
  return boardSlugs.data;
}

/** "open" lets the page render; "closed" (a real sheet reference no longer listed) gets 410; "missing" gets 404. */
async function jobVerdict(slug: string): Promise<"open" | "closed" | "missing"> {
  const { live, slugs } = await jobSlugs();
  if (slugs.has(slug)) return "open";
  if (!isRealRefSlug(slug)) return "missing";
  // Without the live sheet we cannot tell a closed role from an open one: let the page say so calmly.
  return live ? "closed" : "open";
}

async function findRedirect(path: string) {
  const [row] = await db.select({ to: redirects.toPath }).from(redirects).where(eq(redirects.fromPath, path));
  return row?.to ?? null;
}

export async function proxy(req: NextRequest) {
  const host = normalizeHost(req.headers.get("host") ?? "");
  const { pathname } = req.nextUrl;

  if (host !== ADMIN_HOST) {
    // Previews (*.vercel.app) and any other alias must never be indexed.
    const tag = <T extends NextResponse>(res: T) => (host === PUBLIC_HOST ? res : noindex(res));
    if (adminOnly.test(pathname)) return tag(notFound());
    // Every public page and blog URL is lower-case: send wrong-case links (/About, /Blog/Post) to the real URL instead of a 404.
    const lower = pathname.toLowerCase();
    if (lower !== pathname && (pagePaths.has(lower) || /^\/blog(\/|$)/.test(lower))) {
      const url = req.nextUrl.clone();
      url.pathname = lower;
      return tag(NextResponse.redirect(url, 308));
    }
    if (postPath.test(pathname)) {
      const to = await findRedirect(pathname).catch(() => null);
      if (to) return tag(NextResponse.redirect(new URL(to, req.url), 301));
    }
    // The 410 page is only reachable through the rewrite below.
    if (/^\/_job-closed(\/|$)/.test(pathname)) return noindex(NextResponse.rewrite(new URL(NOT_FOUND_PATH, req.url)));
    const role = JOB_SLUG_PATH.exec(pathname);
    if (role) {
      const verdict = await jobVerdict(role[1]).catch(() => "open" as const);
      if (verdict === "closed") return noindex(NextResponse.rewrite(new URL(`/_job-closed/${role[1]}`, req.url), { status: 410 }));
      if (verdict === "missing") return noindex(NextResponse.rewrite(new URL(NOT_FOUND_PATH, req.url)));
    }
    // Unknown blog URLs get the branded 404 (real <title>, status 404). Next 16 serves an empty error shell when a dynamic page calls
    // notFound(), so the check runs here: rewriting to a path no route matches renders src/app/not-found.tsx with a 404 status.
    const target = parseBlogPath(pathname);
    if (target && !(await blogTargetExists(target).catch(() => true))) {
      const res = noindex(NextResponse.rewrite(new URL(NOT_FOUND_PATH, req.url)));
      // Replace the 5-minute edge cache next.config.ts puts on blog URLs: a cached 404 would hide a post published at this URL.
      res.headers.set("Cache-Control", "public, max-age=0, must-revalidate");
      return res;
    }
    return tag(NextResponse.next());
  }

  if (shared.test(pathname)) return NextResponse.next();

  if (pathname === "/robots.txt") {
    return new NextResponse("User-agent: *\nDisallow: /\n", {
      headers: { "Content-Type": "text/plain", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow, noarchive" },
    });
  }

  let res: NextResponse;
  if (/^\/api\/auth(\/|$)/.test(pathname)) {
    res = NextResponse.next();
  } else if (pathname.startsWith("/studio")) {
    return noindex(notFound(), "noindex, nofollow, noarchive");
  } else {
    const url = req.nextUrl.clone();
    url.pathname = pathname === "/" ? "/studio" : `/studio${pathname}`;
    res = NextResponse.rewrite(url);
  }

  res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.headers.set("Cache-Control", "no-store");
  return res;
}
