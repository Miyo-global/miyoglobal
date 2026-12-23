import Image from "next/image";
import Link from "next/link";
import { Crumbs } from "@/components/blog-index";
import { PostCard, fmtDate } from "@/components/post-card";
import { Icon } from "@/components/ui/Icon";
import { isPublished } from "@/lib/content";
import { headingIds, renderHtml, wordCount, type Doc } from "@/lib/content";
import { absolute, jsonLdScript, ORG_ID, parseCustomJsonLd, siteGraph, SITE_NAME, SITE_URL } from "@/lib/seo";
import { related, type PostData } from "@/server/services/public";

type AuthorRow = PostData["author"];

const chipLink = "inline-flex items-center min-h-6 font-label text-label-md text-on-surface underline decoration-outline-variant underline-offset-4 hover:decoration-current";

/**
 * A Studio account such as "MIYO Admin" is not a person a reader can trust or verify. Posts by such an account,
 * and posts with no author, are bylined to the Organization (MIYO Global) and never emitted as a Person.
 */
export function isGenericAuthor(a: { name: string; slug: string } | null | undefined): boolean {
  if (!a) return true;
  const name = a.name.trim();
  return !name || /\b(admin|administrator|editor|editorial|team|staff|webmaster|user)\b/i.test(name) || /admin/i.test(a.slug) || name.toLowerCase() === SITE_NAME.toLowerCase();
}

const personOf = (a: NonNullable<AuthorRow>) => ({
  "@type": "Person",
  "@id": `${absolute(`/blog/author/${a.slug}`)}#person`,
  name: a.name,
  url: absolute(`/blog/author/${a.slug}`),
  sameAs: a.sameAs.length ? a.sameAs : undefined,
});

// Grows each custom HTML frame to the height its content reports (see htmlBlockFrame); only the frame's own window counts.
const FRAME_RESIZE = `addEventListener("message",function(e){var h=e.data&&e.data.miyoHtmlHeight;if(typeof h!=="number")return;document.querySelectorAll("iframe.b-html").forEach(function(f){if(f.contentWindow===e.source)f.style.height=Math.min(Math.max(h,40),20000)+"px"})})`;

/** A table of contents is printed on long posts only: three or more H2/H3 sections. */
const TOC_MIN = 3;

/** `preview`: rendered on the admin host, so site links point at NEXT_PUBLIC_SITE_URL instead of relative paths. */
export async function PostView({ data, preview = false }: { data: PostData; preview?: boolean }) {
  const { post, cover, categoryName, categorySlug, tags } = data;
  const author = isGenericAuthor(data.author) ? null : data.author;
  const reviewer = isGenericAuthor(data.reviewer) ? null : data.reviewer;
  const doc = post.content as Doc;
  const toc = headingIds(doc);
  const showToc = toc.length >= TOC_MIN;
  const base = preview ? SITE_URL : "";
  const rendered = renderHtml(doc);
  const html = preview ? rendered.replaceAll('href="/', `href="${SITE_URL}/`) : rendered;
  const minutes = wordCount(doc) ? Math.max(1, post.readingMinutes) : 0;
  const published = post.publishedAt ?? post.createdAt;
  const updated = post.updatedAt.getTime() - published.getTime() > 86_400_000;
  const url = absolute(`/blog/${post.slug}`);
  const more = await related(post.id, post.categoryId, tags.map((t) => t.id));

  const article = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    mainEntityOfPage: url,
    headline: post.title,
    description: post.metaDescription || post.excerpt || undefined,
    image: cover ? [cover.ogUrl ? absolute(cover.ogUrl) : absolute(cover.url)] : [absolute(`/blog/${post.slug}/og`)],
    datePublished: published.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    wordCount: html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length,
    articleSection: categoryName ?? undefined,
    keywords: post.focusKeyword || undefined,
    inLanguage: "en",
    isPartOf: { "@id": `${SITE_URL}/blog#blog` },
    // Same @id the author page gives its Person, so both pages describe one entity. Generic accounts resolve to the Organization.
    author: author ? personOf(author) : { "@id": ORG_ID },
    reviewedBy: reviewer ? personOf(reviewer) : undefined,
    publisher: { "@id": ORG_ID },
  };
  const trail = [
    { name: "Home", href: "/" },
    { name: "Blog", href: "/blog" },
    ...(categoryName && categorySlug ? [{ name: categoryName, href: `/blog/category/${categorySlug}` }] : []),
    { name: post.title, href: `/blog/${post.slug}` },
  ];
  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.href === "/" ? `${SITE_URL}/` : absolute(c.href) })),
  };
  const faq = post.faq.length
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: post.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      }
    : null;
  const custom = post.customJsonLd ? parseCustomJsonLd(post.customJsonLd) : null;
  // The shared WebSite and Organization nodes are emitted too, so the publisher and author @id resolve on this page.
  const schemas = [article, crumbs, faq, custom?.ok ? custom.value : null, { "@context": "https://schema.org", "@graph": siteGraph() }].filter(Boolean);
  const share = encodeURIComponent(url);
  const shareTitle = encodeURIComponent(post.title);

  const dot = <span aria-hidden="true">·</span>;
  const link = "text-on-surface font-semibold hover:underline";

  return (
    <article className="b-post">
      {schemas.map((s, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(s) }} />
      ))}
      <header className="bg-surface py-12 border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-5 xl:px-10 flex flex-col gap-5">
          <Crumbs items={trail.map((c) => ({ ...c, href: `${base}${c.href}` }))} />
          {categoryName && categorySlug && (
            <Link href={`${base}/blog/category/${categorySlug}`} className="self-start font-label text-label-sm uppercase text-on-surface-variant hover:text-on-surface hover:underline">
              {categoryName}
            </Link>
          )}
          <h1 className="max-w-4xl font-headline text-display-lg-mobile lg:text-headline-lg text-on-surface text-balance [overflow-wrap:anywhere]">{post.title}</h1>
          {post.excerpt && <p className="max-w-3xl font-body text-body-lg text-on-surface-variant">{post.excerpt}</p>}
          <p className="b-byline flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-body-sm text-on-surface-variant">
            <span>
              By{" "}
              {author ? (
                <Link href={`${base}/blog/author/${author.slug}`} className={link}>
                  {author.name}
                </Link>
              ) : (
                <a href={`${base}/about`} className={link}>
                  {SITE_NAME}
                </a>
              )}
            </span>
            {reviewer && (
              <>
                {dot}
                <span>
                  Reviewed by{" "}
                  <Link href={`${base}/blog/author/${reviewer.slug}`} className={link}>
                    {reviewer.name}
                  </Link>
                </span>
              </>
            )}
            {dot}
            {post.status === "scheduled" ? (
              <span>{post.scheduledAt ? <>Scheduled for <time dateTime={post.scheduledAt.toISOString()}>{fmtDate(post.scheduledAt)}</time>, not published</> : "Scheduled, not published"}</span>
            ) : isPublished(post) ? (
              <>
                <span>
                  Published <time dateTime={published.toISOString()}>{fmtDate(published)}</time>
                </span>
                {updated && (
                  <>
                    {dot}
                    <span>
                      Updated <time dateTime={post.updatedAt.toISOString()}>{fmtDate(post.updatedAt)}</time>
                    </span>
                  </>
                )}
              </>
            ) : (
              <span>Draft, not published</span>
            )}
            {minutes > 0 && (
              <>
                {dot}
                <span>{minutes} min read</span>
              </>
            )}
          </p>
          {cover && (
            <figure className="mt-2 rounded-lg overflow-hidden border border-outline-variant bg-surface-container-low">
              <Image
                src={cover.url}
                alt={cover.alt}
                width={cover.width}
                height={cover.height}
                priority
                sizes="(max-width: 1280px) 100vw, 1216px"
                quality={75}
                placeholder={cover.blurDataUrl ? "blur" : "empty"}
                blurDataURL={cover.blurDataUrl ?? undefined}
                className="w-full aspect-video object-cover"
              />
            </figure>
          )}
        </div>
      </header>

      <section className="bg-surface py-section border-b border-outline-variant" aria-label="Article">
        <div className="max-w-7xl mx-auto px-5 xl:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-8 min-w-0 flex flex-col gap-8">
            {post.quickAnswer && (
              <div className="b-quick p-6 rounded-lg bg-primary-container border border-outline-variant">
                <p className="font-label text-label-sm uppercase text-on-primary-container mb-2">Quick answer</p>
                <p className="font-body text-body-md text-on-primary-container">{post.quickAnswer}</p>
              </div>
            )}
            <div className="b-body" dangerouslySetInnerHTML={{ __html: html }} />
            {html.includes('class="b-html"') && <script dangerouslySetInnerHTML={{ __html: FRAME_RESIZE }} />}
            {post.faq.length > 0 && (
              <section className="flex flex-col gap-4 pt-4 border-t border-outline-variant" aria-labelledby="faq">
                <h2 id="faq" className="font-headline text-headline-sm text-on-surface scroll-mt-28">
                  Frequently asked questions
                </h2>
                <div className="flex flex-col gap-3">
                  {post.faq.map((f) => (
                    <details key={f.q} className="group p-4 rounded-lg bg-surface-container-low border border-outline-variant">
                      <summary className="flex items-start justify-between gap-4 cursor-pointer list-none font-headline text-title-md text-on-surface [&::-webkit-details-marker]:hidden">
                        {f.q}
                        <Icon name="keyboard_arrow_down" className="size-6 shrink-0 text-on-surface-variant transition-transform duration-state-change group-open:rotate-180" />
                      </summary>
                      <p className="mt-2 font-body text-body-sm text-on-surface-variant">{f.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}
            {post.sources.length > 0 && (
              <section className="p-6 rounded-lg bg-surface-container-low border border-outline-variant" aria-labelledby="sources">
                <h2 id="sources" className="font-headline text-title-lg text-on-surface mb-3">
                  Sources &amp; further reading
                </h2>
                <ul className="flex flex-col gap-2 font-body text-body-sm list-disc pl-5">
                  {post.sources.map((s) => (
                    <li key={s.url}>
                      <a href={s.url} rel="noopener noreferrer nofollow" target="_blank" className="text-on-surface underline underline-offset-2 hover:decoration-2">
                        {s.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <div className="flex flex-col gap-4 pt-6 border-t border-outline-variant">
              <div className="b-share flex flex-wrap items-center gap-x-5 gap-y-2" role="group" aria-label="Share this article">
                <span className="font-label text-label-sm uppercase text-on-surface-variant">Share</span>
                <a className={chipLink} href={`https://www.linkedin.com/sharing/share-offsite/?url=${share}`} target="_blank" rel="noopener noreferrer">
                  LinkedIn
                </a>
                <a className={chipLink} href={`https://twitter.com/intent/tweet?url=${share}&text=${shareTitle}`} target="_blank" rel="noopener noreferrer">
                  X
                </a>
                <a className={chipLink} href={`mailto:?subject=${shareTitle}&body=${share}`}>
                  Email
                </a>
              </div>
              {tags.length > 0 && (
                <p className="b-tags flex flex-wrap items-center gap-x-5 gap-y-2">
                  <span className="font-label text-label-sm uppercase text-on-surface-variant">Tags</span>
                  {tags.map((t) => (
                    <Link key={t.id} className={chipLink} href={`${base}/blog/tag/${t.slug}`}>
                      {t.name}
                    </Link>
                  ))}
                </p>
              )}
            </div>
            <aside className="b-author flex items-start gap-4 p-6 rounded-lg bg-surface-container-low border border-outline-variant" aria-label={author ? "About the author" : "About the publisher"}>
              <span className="size-12 shrink-0 rounded-DEFAULT bg-primary text-accent font-headline text-title-md font-bold grid place-items-center" aria-hidden="true">
                {(author?.name ?? "MG")
                  .split(/\s+/)
                  .map((w) => w[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
              </span>
              <div className="flex flex-col gap-1 min-w-0">
                {author ? (
                  <>
                    <p className="font-headline text-title-lg text-on-surface">
                      <Link href={`${base}/blog/author/${author.slug}`} className="hover:underline">
                        {author.name}
                      </Link>
                    </p>
                    {author.credentials && <p className="font-label text-label-md text-on-surface-variant">{author.credentials}</p>}
                    {author.bio && <p className="font-body text-body-sm text-on-surface-variant">{author.bio}</p>}
                  </>
                ) : (
                  <>
                    <p className="font-headline text-title-lg text-on-surface">
                      <a href={`${base}/about`} className="hover:underline">
                        {SITE_NAME}
                      </a>
                    </p>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      Written and reviewed by the {SITE_NAME} team. Read how articles are researched, reviewed and corrected in our{" "}
                      <a href={`${base}/editorial-policy`} className="text-on-surface underline underline-offset-2">
                        editorial policy
                      </a>
                      .
                    </p>
                  </>
                )}
              </div>
            </aside>
          </div>

          {/* Below lg the wrapper dissolves (display: contents) so the TOC can sit above the body and the CTA below it. */}
          <div className="contents lg:col-span-4 lg:flex lg:flex-col lg:gap-6 lg:sticky lg:top-28">
            {showToc && (
              <nav className="b-toc order-first lg:order-none p-6 rounded-lg bg-surface-container-low border border-outline-variant flex flex-col gap-3 lg:max-h-[calc(100vh-16rem)] lg:overflow-y-auto" aria-labelledby="b-toc-title">
                <p id="b-toc-title" className="font-label text-label-sm uppercase text-on-surface-variant">
                  In this article
                </p>
                <ol role="list" className="flex flex-col gap-2 font-body text-body-sm text-on-surface-variant">
                  {toc.map((t) => (
                    <li key={t.id} className={t.level === 3 ? "pl-4" : undefined}>
                      <a href={`#${t.id}`} className="hover:text-on-surface hover:underline">
                        {t.text}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            <section className="p-6 rounded-lg bg-primary text-on-primary flex flex-col gap-4" aria-labelledby="b-cta-title">
              <h2 id="b-cta-title" className="font-headline text-title-lg text-on-primary">
                Building a team in India or the UAE?
              </h2>
              <p className="font-body text-body-sm text-primary-container">Talk to our delivery team for a structured ramp-up plan and transparent timelines.</p>
              <Link href={`${base}/contact`} className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-accent text-on-accent font-label text-label-lg hover:opacity-90">
                Let&apos;s Talk
              </Link>
            </section>
          </div>
        </div>
      </section>

      {more.length > 0 && (
        <section className="bg-surface-container-low py-section" aria-labelledby="related">
          <div className="max-w-7xl mx-auto px-5 xl:px-10">
            <h2 id="related" className="font-headline text-headline-sm text-on-surface mb-8">
              Related articles
            </h2>
            <ul role="list" className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {more.map((p) => (
                <li key={p.id}>
                  <PostCard post={p} base={base} compact />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </article>
  );
}
