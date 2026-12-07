import { NOINDEX } from "@/lib/seo";
import { getBoard } from "@/server/job-board";
import { jobSitemapUrls, urlset } from "../sitemap.xml/urls";

export const revalidate = 600;

/** Real (non-sample) roles plus the sector and city hubs that clear the indexing threshold. */
export async function GET() {
  if (NOINDEX) return new Response(null, { status: 404 });
  const { jobs, live } = await getBoard();
  // A sheet outage must not publish an empty sitemap; a 503 tells crawlers to come back.
  if (!live) return new Response(null, { status: 503, headers: { "Retry-After": "600" } });
  return urlset(jobSitemapUrls(jobs));
}
