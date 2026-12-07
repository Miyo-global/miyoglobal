import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { PostCard } from "@/components/post-card";
import { Pager } from "@/components/pager";
import { ButtonLink, PageHero } from "@/components/ui";
import { JOURNAL_COPY } from "@/content/insights";
import { PER_PAGE, blogPages, categoriesWithPosts, byCategoryId, latest } from "@/server/services/public";

/** Visible trail for every journal page: Home / Insights / Journal (/ ...). Mirrors the BreadcrumbList JSON-LD. */
export const journalCrumbs = (...rest: { name: string; href: string }[]) => [
  { name: "Home", href: "/" },
  { name: "Insights", href: "/insights" },
  { name: "Journal", href: "/blog" },
  ...rest,
];

export function BlogSearch({ q }: { q?: string }) {
  return (
    <form className="b-search" action="/blog/search" role="search" aria-label="Search the journal">
      <label htmlFor="b-q" className="mono b-search-label">
        {JOURNAL_COPY.searchLabel}
      </label>
      <div className="b-search-row">
        <input id="b-q" name="q" type="search" defaultValue={q} placeholder="GCC, Oracle, onboarding" maxLength={80} required />
        <button className="btn btn-primary">Search</button>
      </div>
    </form>
  );
}

/** Masthead for the journal's listing pages (category, tag, author, search). */
export function ListingHero({ crumbs, eyebrow, title, lead, aside }: { crumbs: { name: string; href: string }[]; eyebrow: string; title: ReactNode; lead?: ReactNode; aside?: ReactNode }) {
  return <PageHero crumbs={crumbs} eyebrow={eyebrow} title={title} lead={lead} aside={aside} />;
}

export async function BlogIndex({ page }: { page: number }) {
  const [pages, cats] = await Promise.all([blogPages(), categoriesWithPosts()]);
  if (page > pages) notFound();
  const posts = await latest(PER_PAGE + (page === 1 ? 1 : 0), page === 1 ? 0 : PER_PAGE * (page - 1) + 1);
  const featured = page === 1 ? posts[0] : null;
  const grid = featured ? posts.slice(1) : posts;
  const rails = page === 1 ? await Promise.all(cats.map(async (c) => ({ c, posts: await byCategoryId(c.id, 3) }))) : [];
  const crumbs = page === 1 ? journalCrumbs() : journalCrumbs({ name: `Page ${page}`, href: `/blog/page/${page}` });
  return (
    <>
      <PageHero
        crumbs={crumbs}
        eyebrow={page === 1 ? JOURNAL_COPY.eyebrow : `${JOURNAL_COPY.eyebrow} · Page ${page} of ${pages}`}
        title={
          page === 1 ? (
            <>
              {JOURNAL_COPY.title.before}
              <em>{JOURNAL_COPY.title.em}</em>
            </>
          ) : (
            <>Articles, page {page}</>
          )
        }
        lead={JOURNAL_COPY.lead}
        aside={<BlogSearch />}
      />
      {cats.length > 0 && (
        <nav className="b-topics" aria-label="Topics">
          <div className="wrap b-topics-inner">
            <span className="mono b-topics-label">Topics</span>
            <ul role="list">
              {cats.map((c) => (
                <li key={c.id}>
                  <Link href={`/blog/category/${c.slug}`}>{c.name}</Link>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      )}
      <div className="wrap">
        {featured && (
          <section className="b-sec" aria-labelledby="b-featured">
            <h2 id="b-featured" className="mono b-sec-label">
              Featured
            </h2>
            <PostCard post={featured} large />
          </section>
        )}
        {grid.length > 0 && (
          <section className="b-sec" aria-labelledby="latest">
            <h2 id="latest" className="h2 b-sec-title">
              {page === 1 ? JOURNAL_COPY.latest : `Page ${page}`}
            </h2>
            <div className="b-grid">
              {grid.map((p) => (
                <PostCard key={p.id} post={p} />
              ))}
            </div>
            <Pager page={page} pages={pages} base="/blog" />
          </section>
        )}
        {!featured && grid.length === 0 && (
          <section className="b-sec b-empty-state" aria-labelledby="b-empty">
            <h2 id="b-empty" className="h3">
              Nothing published yet.
            </h2>
            <p className="muted">{JOURNAL_COPY.empty}</p>
            <ButtonLink variant="ghost" href="/insights">
              Go to insights
            </ButtonLink>
          </section>
        )}
        {rails
          .filter((r) => r.posts.length)
          .map(({ c, posts: ps }) => (
            <section className="b-sec" key={c.id} aria-labelledby={`rail-${c.slug}`}>
              <div className="b-sec-head">
                <h2 id={`rail-${c.slug}`} className="h3">
                  {c.name}
                </h2>
                <ButtonLink href={`/blog/category/${c.slug}`} variant="ghost">
                  All {c.name}
                </ButtonLink>
              </div>
              <div className="b-grid">
                {ps.map((p) => (
                  <PostCard key={p.id} post={p} />
                ))}
              </div>
            </section>
          ))}
      </div>
    </>
  );
}
