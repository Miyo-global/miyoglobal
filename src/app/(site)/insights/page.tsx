import Image from "next/image";
import Link from "next/link";
import { fmtDate } from "@/components/post-card";
import { JsonLd } from "@/components/JsonLd";
import { Arrow, ButtonLink, CtaSlab, PageHero, SampleBadge } from "@/components/ui";
import { INSIGHTS_COPY as C, INSIGHTS_META } from "@/content/insights";
import { defineMeta, pageGraph } from "@/lib/meta";
import { categoriesWithPosts, latest, type CardPost } from "@/server/services/public";
import { InsightsFilter, type InsightItem } from "./InsightsFilter";
import "@/styles/pages/insights.css";

export const revalidate = 300;
export const metadata = defineMeta(INSIGHTS_META);

/** The hub must render with an empty or unreachable blog database: any failure reads as "nothing published yet". */
async function load(): Promise<{ posts: CardPost[]; topics: { slug: string; name: string }[] }> {
  try {
    const [posts, cats] = await Promise.all([latest(13), categoriesWithPosts()]);
    return { posts, topics: cats.map((c) => ({ slug: c.slug, name: c.name })) };
  } catch {
    return { posts: [], topics: [] };
  }
}

const toItem = (p: CardPost): InsightItem => ({ id: p.id, slug: p.slug, title: p.title, excerpt: p.excerpt || null, category: p.categoryName, categorySlug: p.categorySlug, date: fmtDate(p.publishedAt), minutes: p.readingMinutes });

export default async function InsightsPage() {
  const { posts, topics } = await load();
  const [featured, ...rest] = posts;
  const shownTopics = topics.filter((t) => rest.some((p) => p.categorySlug === t.slug));
  return (
    <>
      <JsonLd data={pageGraph(INSIGHTS_META)} />
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, ...INSIGHTS_META.crumbs!]}
        eyebrow={C.eyebrow}
        title={
          <>
            {C.title.before}
            <em>{C.title.em}</em>
          </>
        }
        lead={C.lead}
        aside={
          <ul className="ins-index" role="list" aria-label="In this section">
            <li>
              <Link href="/blog">
                <span className="ins-index-name">MIYO Journal</span>
                <span className="ins-index-text">Articles and guides, searchable by topic</span>
                <Arrow />
              </Link>
            </li>
            <li>
              <Link href="/insights/salary-guide">
                <span className="ins-index-name">
                  Salary guide <SampleBadge />
                </span>
                <span className="ins-index-text">Role and city quartiles, with a pay check</span>
                <Arrow />
              </Link>
            </li>
          </ul>
        }
      />

      {featured ? (
        <section className="section ins-featured" aria-labelledby="ins-featured-title">
          <div className="wrap">
            <p className="mono ins-label">{C.featuredLabel}</p>
            <article className="grid split-7-5 ins-feature">
              <div className="ins-feature-main">
                <h2 id="ins-featured-title" className="h2 ins-feature-title">
                  <Link href={`/blog/${featured.slug}`}>{featured.title}</Link>
                </h2>
                {featured.excerpt && <p className="lead">{featured.excerpt}</p>}
                <ButtonLink href={`/blog/${featured.slug}`} variant="ghost">
                  Read the article
                </ButtonLink>
              </div>
              <div className="ins-feature-aside">
                {featured.coverUrl && (
                  <Image className="ins-feature-img" src={featured.coverUrl} alt={featured.coverAlt ?? ""} width={featured.coverWidth ?? 1200} height={featured.coverHeight ?? 750} sizes="(max-width: 768px) 100vw, 40vw" priority quality={75} />
                )}
                <dl className="ins-facts">
                  {featured.categoryName && featured.categorySlug && (
                    <div>
                      <dt className="mono">Topic</dt>
                      <dd>
                        <Link href={`/blog/category/${featured.categorySlug}`}>{featured.categoryName}</Link>
                      </dd>
                    </div>
                  )}
                  {featured.publishedAt && (
                    <div>
                      <dt className="mono">Published</dt>
                      <dd>
                        <time dateTime={featured.publishedAt.toISOString()}>{fmtDate(featured.publishedAt)}</time>
                      </dd>
                    </div>
                  )}
                  {featured.readingMinutes > 0 && (
                    <div>
                      <dt className="mono">Reading time</dt>
                      <dd>{featured.readingMinutes} min</dd>
                    </div>
                  )}
                </dl>
              </div>
            </article>
          </div>
        </section>
      ) : (
        <section className="section ins-empty" aria-labelledby="ins-empty-title">
          <div className="wrap grid split-5-7">
            <p className="mono ins-label">Journal</p>
            <div>
              <h2 id="ins-empty-title" className="h2">
                {C.empty.title}
              </h2>
              <p className="lead ins-empty-text">{C.empty.text}</p>
              <div className="row ins-empty-links">
                <ButtonLink href="/insights/salary-guide" variant="secondary">
                  Open the salary guide
                </ButtonLink>
                <ButtonLink href="/blog" variant="ghost">
                  Visit the journal
                </ButtonLink>
              </div>
            </div>
          </div>
        </section>
      )}

      {rest.length > 0 && (
        <section className="section ins-latest" aria-labelledby="ins-latest-title">
          <div className="wrap grid split-3-9">
            <div className="ins-latest-head">
              <h2 id="ins-latest-title" className="h3">
                {C.latestTitle}
              </h2>
              <ButtonLink href="/blog" variant="ghost">
                {C.journalLink}
              </ButtonLink>
            </div>
            <InsightsFilter items={rest.map(toItem)} topics={shownTopics} label={C.filterLabel} allLabel={C.all} />
          </div>
        </section>
      )}

      <section className="section ins-tool" aria-labelledby="ins-tool-title">
        <div className="wrap grid split-5-7">
          <div>
            <p className="mono ins-label">
              {C.toolEyebrow} <SampleBadge />
            </p>
            <h2 id="ins-tool-title" className="h2">
              {C.toolTitle}
            </h2>
          </div>
          <div className="ins-tool-body">
            <p className="lead">{C.toolText}</p>
            <ButtonLink href="/insights/salary-guide" variant="ghost">
              {C.toolLink}
            </ButtonLink>
          </div>
        </div>
      </section>

      <CtaSlab title={C.cta.title} text={C.cta.text} />
    </>
  );
}
