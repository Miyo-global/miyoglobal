import Image from "next/image";
import Link from "next/link";
import { PostCard, fmtDate } from "@/components/post-card";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { isPublished } from "@/lib/content";
import { headingIds, renderHtml, wordCount, type Doc } from "@/lib/content";
import { absolute, jsonLdScript, ORG_ID, parseCustomJsonLd, siteGraph, SITE_NAME, SITE_URL } from "@/lib/seo";
import { related, type PostData } from "@/server/services/public";

type AuthorRow = PostData["author"];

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
    { name: "Insights", href: "/insights" },
    { name: "Journal", href: "/blog" },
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

  return (
    <article className="b-post">
      {schemas.map((s, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(s) }} />
      ))}
      <header className="b-post-head">
        <div className="wrap-read">
          <Breadcrumbs items={trail.map((c) => ({ ...c, href: `${base}${c.href}` }))} />
          {categoryName && categorySlug && (
            <p className="mono b-kicker">
              <Link href={`${base}/blog/category/${categorySlug}`}>{categoryName}</Link>
            </p>
          )}
          <h1 className="b-post-title">{post.title}</h1>
          {post.excerpt && <p className="lead b-post-dek">{post.excerpt}</p>}
          <dl className="mono b-byline">
            <div>
              <dt>By</dt>
              <dd>{author ? <Link href={`${base}/blog/author/${author.slug}`}>{author.name}</Link> : <a href={`${base}/about`}>{SITE_NAME}</a>}</dd>
            </div>
            {reviewer && (
              <div>
                <dt>Reviewed by</dt>
                <dd>
                  <Link href={`${base}/blog/author/${reviewer.slug}`}>{reviewer.name}</Link>
                </dd>
              </div>
            )}
            {post.status === "scheduled" ? (
              <div>
                <dt>Status</dt>
                <dd>{post.scheduledAt ? <>Scheduled for <time dateTime={post.scheduledAt.toISOString()}>{fmtDate(post.scheduledAt)}</time>, not published</> : "Scheduled, not published"}</dd>
              </div>
            ) : isPublished(post) ? (
              <>
                <div>
                  <dt>Published</dt>
                  <dd>
                    <time dateTime={published.toISOString()}>{fmtDate(published)}</time>
                  </dd>
                </div>
                {updated && (
                  <div>
                    <dt>Updated</dt>
                    <dd>
                      <time dateTime={post.updatedAt.toISOString()}>{fmtDate(post.updatedAt)}</time>
                    </dd>
                  </div>
                )}
              </>
            ) : (
              <div>
                <dt>Status</dt>
                <dd>Draft, not published</dd>
              </div>
            )}
            {minutes > 0 && (
              <div>
                <dt>Read</dt>
                <dd>{minutes} min</dd>
              </div>
            )}
          </dl>
        </div>
      </header>
      {cover && (
        <figure className="b-cover">
          <Image src={cover.url} alt={cover.alt} width={cover.width} height={cover.height} priority sizes="(max-width: 1200px) 100vw, 1120px" quality={75} placeholder={cover.blurDataUrl ? "blur" : "empty"} blurDataURL={cover.blurDataUrl ?? undefined} />
        </figure>
      )}
      <div className={`b-post-grid${showToc ? " has-toc" : ""}`}>
        {showToc && (
          <nav className="b-toc" aria-labelledby="b-toc-title">
            <p id="b-toc-title" className="mono b-toc-title">
              In this article
            </p>
            <ol role="list">
              {toc.map((t) => (
                <li key={t.id} className={t.level === 3 ? "l3" : undefined}>
                  <a href={`#${t.id}`}>{t.text}</a>
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className="b-post-main">
          {post.quickAnswer && (
            <div className="b-quick">
              <p className="mono b-quick-label">Quick answer</p>
              <p>{post.quickAnswer}</p>
            </div>
          )}
          <div className="b-body" dangerouslySetInnerHTML={{ __html: html }} />
          {post.faq.length > 0 && (
            <section className="b-box b-faq" aria-labelledby="faq">
              <h2 id="faq">Frequently asked questions</h2>
              {post.faq.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </section>
          )}
          {post.sources.length > 0 && (
            <section className="b-box" aria-labelledby="sources">
              <h2 id="sources">Sources &amp; further reading</h2>
              <ul>
                {post.sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} rel="noopener noreferrer nofollow" target="_blank">
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className="b-share" role="group" aria-label="Share this article">
            <span className="mono">Share</span>
            <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${share}`} target="_blank" rel="noopener noreferrer">
              LinkedIn
            </a>
            <a href={`https://twitter.com/intent/tweet?url=${share}&text=${shareTitle}`} target="_blank" rel="noopener noreferrer">
              X
            </a>
            <a href={`mailto:?subject=${shareTitle}&body=${share}`}>Email</a>
          </div>
          {tags.length > 0 && (
            <p className="b-tags">
              <span className="mono">Tags</span>
              {tags.map((t) => (
                <Link key={t.id} href={`${base}/blog/tag/${t.slug}`}>
                  {t.name}
                </Link>
              ))}
            </p>
          )}
          <aside className="b-author" aria-label={author ? "About the author" : "About the publisher"}>
            <span className="b-avatar mono" aria-hidden="true">
              {(author?.name ?? "MG")
                .split(/\s+/)
                .map((w) => w[0])
                .slice(0, 2)
                .join("")
                .toUpperCase()}
            </span>
            <div>
              {author ? (
                <>
                  <p className="b-author-name">
                    <Link href={`${base}/blog/author/${author.slug}`}>{author.name}</Link>
                  </p>
                  {author.credentials && <p className="mono b-author-cred">{author.credentials}</p>}
                  {author.bio && <p className="b-author-bio">{author.bio}</p>}
                </>
              ) : (
                <>
                  <p className="b-author-name">
                    <a href={`${base}/about`}>{SITE_NAME}</a>
                  </p>
                  <p className="b-author-bio">
                    Written and reviewed by the {SITE_NAME} team. Read how articles are researched, reviewed and corrected in our <a href={`${base}/editorial-policy`}>editorial policy</a>.
                  </p>
                </>
              )}
            </div>
          </aside>
        </div>
      </div>
      {more.length > 0 && (
        <section className="b-related" aria-labelledby="related">
          <div className="wrap">
            <h2 id="related" className="h2 b-sec-title">
              Related articles
            </h2>
            <div className="b-grid">
              {more.map((p) => (
                <PostCard key={p.id} post={p} base={base} />
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}
