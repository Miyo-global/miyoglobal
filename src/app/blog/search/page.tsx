import type { Metadata } from "next";
import { BlogSearch, ListingHero, journalCrumbs } from "@/components/blog-index";
import { PostGrid } from "@/components/post-card";
import { search } from "@/server/services/public";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search the blog | MIYO Global",
  // No canonical: pointing a noindex page at /blog sends two opposite signals. robots.txt keeps crawlers out of the ?q= space.
  robots: { index: false, follow: true },
};

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  const results = q ? await search(q) : [];
  return (
    <>
      <ListingHero crumbs={journalCrumbs({ name: "Search", href: "/blog/search" })} eyebrow="The MIYO Journal · Search" title="Search the blog" aside={<BlogSearch q={q} />} />
      {q ? (
        <PostGrid posts={results} title={`${results.length} result${results.length === 1 ? "" : "s"} for “${q}”`} empty="No articles match that search. Try a broader word, such as GCC or hiring." />
      ) : (
        <section className="bg-surface py-section" aria-label="Search results">
          <p className="max-w-7xl mx-auto px-5 xl:px-10 font-body text-body-md text-on-surface-variant">Type a word or phrase above to search article titles and summaries.</p>
        </section>
      )}
    </>
  );
}
