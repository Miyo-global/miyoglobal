import Image from "next/image";
import Link from "next/link";
import type { CardPost } from "@/server/services/public";

export const fmtDate = (d: Date | null) =>
  d ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "";

/**
 * Editorial post card: hairline rule, optional cover, mono meta, serif title. Titles and excerpts are never clamped.
 * `base` prefixes links (the Studio preview passes the public site URL so links leave the admin host).
 */
export function PostCard({ post, large = false, base = "", level = 3 }: { post: CardPost; large?: boolean; base?: string; level?: 2 | 3 }) {
  const date = post.publishedAt;
  const H = level === 2 ? "h2" : "h3";
  const href = `${base}/blog/${post.slug}`;
  return (
    <article className={`b-card${large ? " b-card-large" : ""}${post.coverUrl ? " has-img" : ""}`}>
      {post.coverUrl && (
        <Link href={href} className="b-card-img" tabIndex={-1} aria-hidden="true">
          <Image
            src={post.coverUrl}
            alt=""
            width={post.coverWidth ?? 1200}
            height={post.coverHeight ?? 750}
            sizes={large ? "(max-width: 1024px) 100vw, 58vw" : "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"}
            placeholder={post.coverBlur ? "blur" : "empty"}
            blurDataURL={post.coverBlur ?? undefined}
            priority={large}
            quality={75}
          />
        </Link>
      )}
      <div className="b-card-body">
        <p className="mono b-meta">
          {post.categoryName && post.categorySlug && (
            <Link href={`${base}/blog/category/${post.categorySlug}`} className="b-meta-cat">
              {post.categoryName}
            </Link>
          )}
          {date && <time dateTime={date.toISOString()}>{fmtDate(date)}</time>}
          {post.readingMinutes > 0 && <span>{post.readingMinutes} min read</span>}
        </p>
        <H className="b-card-title">
          <Link href={href}>{post.title}</Link>
        </H>
        {post.excerpt && <p className="b-excerpt">{post.excerpt}</p>}
      </div>
    </article>
  );
}

/** A labelled grid of cards for listing pages (category, tag, author, search), with an h2 so heading levels never skip. */
export function PostGrid({ posts, title, empty = "No articles yet.", base = "" }: { posts: CardPost[]; title: string; empty?: string; base?: string }) {
  return (
    <section className="b-sec" aria-labelledby="b-grid-title">
      <h2 id="b-grid-title" className="mono b-sec-label">
        {title}
      </h2>
      {posts.length ? (
        <div className="b-grid">
          {posts.map((p) => (
            <PostCard key={p.id} post={p} base={base} />
          ))}
        </div>
      ) : (
        <p className="b-empty">{empty}</p>
      )}
    </section>
  );
}
