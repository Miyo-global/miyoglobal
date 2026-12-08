import { NOINDEX } from "@/lib/seo";
import { atsLinked } from "@/server/ats";
import { getBoard } from "@/server/job-board";
import { sitemapEntries } from "@/server/services/public";
import { sitemapUrls, urlset } from "../sitemap.xml/urls";

export const dynamic = "force-dynamic";

/** Careers pages exist only with the ATS linked, so they are listed only then (and never on noindex hosts). */
async function careerUrls() {
  if (!atsLinked()) return [];
  const { jobs } = await getBoard();
  return [{ loc: "/careers" }, ...jobs.map((j) => ({ loc: `/careers/${j.slug}`, lastmod: j.postedAt ?? undefined }))];
}

export async function GET() {
  if (NOINDEX) return new Response(null, { status: 404 });
  return urlset([...sitemapUrls(await sitemapEntries()).pages, ...(await careerUrls())]);
}
