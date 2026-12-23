import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { FeaturedCard, PostCard } from "@/components/post-card";
import { Pager } from "@/components/pager";
import { Icon } from "@/components/ui/Icon";
import { PER_PAGE, blogPages, categoriesWithPosts, byCategoryId, latest } from "@/server/services/public";

export type Crumb = { name: string; href: string };

/** Visible trail for every blog page: Home / Blog (/ ...). Mirrors the BreadcrumbList JSON-LD. */
export const journalCrumbs = (...rest: Crumb[]): Crumb[] => [{ name: "Home", href: "/" }, { name: "Blog", href: "/blog" }, ...rest];

/** Visible breadcrumb trail; the last item is the current page. */
export function Crumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="crumbs font-body text-body-sm text-on-surface-variant">
      <ol role="list" className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map((c, i) => (
          <li key={c.href} className="flex items-center gap-2 min-w-0">
            {i > 0 && <span aria-hidden="true">/</span>}
            {i < items.length - 1 ? (
              <Link href={c.href} className="hover:text-on-surface hover:underline">
                {c.name}
              </Link>
            ) : (
              <span aria-current="page" className="text-on-surface [overflow-wrap:anywhere]">
                {c.name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function BlogSearch({ q }: { q?: string }) {
  return (
    <form className="b-search relative w-full sm:w-80" action="/blog/search" role="search" aria-label="Search the blog">
      <label htmlFor="b-q" className="sr-only">
        Search articles
      </label>
      <Icon name="search" className="absolute left-3 top-2.5 size-5 text-on-surface-variant pointer-events-none" />
      <input
        id="b-q"
        name="q"
        type="search"
        defaultValue={q}
        placeholder="Search articles..."
        maxLength={80}
        required
        className="w-full pl-10 pr-20 py-2 rounded-DEFAULT bg-surface border border-outline-variant text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
      />
      <button type="submit" className="absolute right-1 top-1 bottom-1 px-3 rounded-sm bg-primary text-on-primary font-label text-label-md hover:opacity-90">
        Search
      </button>
    </form>
  );
}

const chip = "inline-flex items-center px-4 py-2 rounded-DEFAULT font-label text-label-md transition-colors duration-state-change";
const chipOn = `${chip} bg-primary text-on-primary`;
const chipOff = `${chip} bg-surface border border-outline-variant text-on-surface-variant hover:border-primary hover:text-on-surface`;

/** Category links in the listing header ("All" plus one per category with posts). */
export function TopicChips({ cats, active }: { cats: { id: number; slug: string; name: string }[]; active?: string }) {
  if (!cats.length) return null;
  return (
    <nav aria-label="Topics">
      <ul role="list" className="flex flex-wrap items-center gap-2">
        <li>
          <Link href="/blog" className={active ? chipOff : chipOn} aria-current={active ? undefined : "page"}>
            All
          </Link>
        </li>
        {cats.map((c) => (
          <li key={c.id}>
            <Link href={`/blog/category/${c.slug}`} className={active === c.slug ? chipOn : chipOff} aria-current={active === c.slug ? "page" : undefined}>
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Header section for every blog listing page (index, category, tag, author, search). */
export function ListingHero({ crumbs, eyebrow, title, lead, aside, children }: { crumbs: Crumb[]; eyebrow: string; title: ReactNode; lead?: ReactNode; aside?: ReactNode; children?: ReactNode }) {
  return (
    <section className="bg-surface py-section border-b border-outline-variant">
      <div className="max-w-7xl mx-auto px-5 xl:px-10 flex flex-col gap-6">
        <Crumbs items={crumbs} />
        <div className="max-w-3xl flex flex-col gap-3">
          <span className="font-label text-label-sm uppercase text-on-surface-variant">{eyebrow}</span>
          <h1 className="font-headline text-display-lg-mobile lg:text-headline-lg text-on-surface [overflow-wrap:anywhere]">{title}</h1>
          {lead && <p className="font-body text-body-lg text-on-surface-variant">{lead}</p>}
        </div>
        {(children || aside) && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <div>{children}</div>
            {aside}
          </div>
        )}
      </div>
    </section>
  );
}

const LEAD = "Practical guides on GCC build-outs, technology staffing and digital delivery, written by the people who do the work.";

export async function BlogIndex({ page }: { page: number }) {
  const [pages, cats] = await Promise.all([blogPages(), categoriesWithPosts()]);
  if (page > pages) notFound();
  const posts = await latest(PER_PAGE + (page === 1 ? 1 : 0), page === 1 ? 0 : PER_PAGE * (page - 1) + 1);
  const featured = page === 1 ? posts[0] : null;
  const grid = featured ? posts.slice(1) : posts;
  // Per-topic rails only add something when there is more than one topic; with one, the grid already shows them all.
  const rails = page === 1 && cats.length > 1 ? await Promise.all(cats.map(async (c) => ({ c, posts: await byCategoryId(c.id, 3) }))) : [];
  const crumbs = page === 1 ? journalCrumbs() : journalCrumbs({ name: `Page ${page}`, href: `/blog/page/${page}` });
  return (
    <>
      <ListingHero
        crumbs={crumbs}
        eyebrow={page === 1 ? "The MIYO Journal" : `The MIYO Journal · Page ${page} of ${pages}`}
        title={page === 1 ? "Straight answers on building global teams" : <>Articles, page {page}</>}
        lead={LEAD}
        aside={<BlogSearch />}
      >
        <TopicChips cats={cats} />
      </ListingHero>
      {featured && (
        <section className="bg-surface-container-low py-12 border-b border-outline-variant" aria-label="Featured article">
          <div className="max-w-7xl mx-auto px-5 xl:px-10">
            <FeaturedCard post={featured} />
          </div>
        </section>
      )}
      {grid.length > 0 && (
        <section className="bg-surface py-section" aria-labelledby="latest">
          <div className="max-w-7xl mx-auto px-5 xl:px-10">
            <h2 id="latest" className="font-headline text-headline-sm text-on-surface mb-8">
              {page === 1 ? "Latest articles" : `Page ${page}`}
            </h2>
            <ul role="list" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {grid.map((p) => (
                <li key={p.id}>
                  <PostCard post={p} />
                </li>
              ))}
            </ul>
            <Pager page={page} pages={pages} base="/blog" />
          </div>
        </section>
      )}
      {featured && grid.length === 0 && pages > 1 && (
        <div className="max-w-7xl mx-auto px-5 xl:px-10 pb-section">
          <Pager page={page} pages={pages} base="/blog" />
        </div>
      )}
      {!featured && grid.length === 0 && (
        <section className="bg-surface py-section" aria-labelledby="b-empty">
          <div className="max-w-7xl mx-auto px-5 xl:px-10 flex flex-col items-start gap-4">
            <h2 id="b-empty" className="font-headline text-headline-sm text-on-surface">
              Nothing published yet.
            </h2>
            <p className="font-body text-body-md text-on-surface-variant max-w-2xl">New articles are in edit. Check back soon.</p>
            <Link href="/" className="inline-flex items-center px-5 py-2.5 rounded-full bg-surface border border-outline-variant text-on-surface font-label text-label-lg hover:border-primary">
              Go to the home page
            </Link>
          </div>
        </section>
      )}
      {rails
        .filter((r) => r.posts.length)
        .map(({ c, posts: ps }) => (
          <section className="bg-surface pb-section" key={c.id} aria-labelledby={`rail-${c.slug}`}>
            <div className="max-w-7xl mx-auto px-5 xl:px-10 pt-section border-t border-outline-variant">
              <div className="flex flex-wrap items-baseline justify-between gap-4 mb-8">
                <h2 id={`rail-${c.slug}`} className="font-headline text-headline-sm text-on-surface">
                  {c.name}
                </h2>
                <Link href={`/blog/category/${c.slug}`} className="inline-flex items-center gap-1 font-label text-label-md text-on-surface hover:underline">
                  All {c.name} <Icon name="arrow_forward" className="size-5" />
                </Link>
              </div>
              <ul role="list" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                {ps.map((p) => (
                  <li key={p.id}>
                    <PostCard post={p} />
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}
    </>
  );
}
