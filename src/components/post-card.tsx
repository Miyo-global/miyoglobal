import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import type { CardPost } from "@/server/services/public";

export const fmtDate = (d: Date | null) =>
  d ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "";

/** "7 Dec 2026 · 12 min read", the meta line under every card. */
export function cardMeta(post: Pick<CardPost, "publishedAt" | "readingMinutes">) {
  return [post.publishedAt ? fmtDate(post.publishedAt) : "", post.readingMinutes > 0 ? `${post.readingMinutes} min read` : ""].filter(Boolean).join(" · ");
}

/**
 * Article card (Stitch blog listing). The whole card is clickable through the title link's stretched ::after,
 * so the card holds a single link. Titles and excerpts are never clamped.
 * `base` prefixes links (the Studio preview passes the public site URL so links leave the admin host).
 * `compact`: related-articles variant (no cover, no excerpt).
 */
export function PostCard({ post, base = "", level = 3, compact = false }: { post: CardPost; base?: string; level?: 2 | 3; compact?: boolean }) {
  const H = level === 2 ? "h2" : "h3";
  const href = `${base}/blog/${post.slug}`;
  const meta = cardMeta(post);
  return (
    <article className="relative h-full flex flex-col justify-between rounded-lg overflow-hidden bg-surface border border-outline-variant hover:border-primary focus-within:border-primary transition-colors duration-state-change">
      <div>
        {post.coverUrl && !compact && (
          <div className="aspect-video bg-surface-container overflow-hidden">
            <Image
              src={post.coverUrl}
              alt=""
              width={post.coverWidth ?? 1200}
              height={post.coverHeight ?? 750}
              sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
              placeholder={post.coverBlur ? "blur" : "empty"}
              blurDataURL={post.coverBlur ?? undefined}
              quality={75}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        <div className="p-6 flex flex-col gap-2">
          {post.categoryName && <span className="font-label text-label-sm uppercase text-on-surface-variant">{post.categoryName}</span>}
          <H className="font-headline text-title-lg text-on-surface [overflow-wrap:anywhere]">
            <Link href={href} className="after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:outline-none">
              {post.title}
            </Link>
          </H>
          {post.excerpt && !compact && <p className="font-body text-body-sm text-on-surface-variant">{post.excerpt}</p>}
        </div>
      </div>
      {meta && <p className={`px-6 py-4 font-body text-body-sm text-on-surface-variant ${compact ? "pt-0" : "border-t border-outline-variant"}`}>{meta}</p>}
    </article>
  );
}

/** Featured article: wide two-column card. Without a cover the left half is a navy panel (no stand-in photos). */
export function FeaturedCard({ post }: { post: CardPost }) {
  const href = `/blog/${post.slug}`;
  const meta = cardMeta(post);
  return (
    <article className="group relative grid grid-cols-1 lg:grid-cols-12 rounded-lg overflow-hidden bg-surface border border-outline-variant hover:border-primary focus-within:border-primary transition-colors duration-state-change">
      <div className="lg:col-span-6 bg-surface-container">
        {post.coverUrl ? (
          <Image
            src={post.coverUrl}
            alt={post.coverAlt || post.title}
            width={post.coverWidth ?? 1200}
            height={post.coverHeight ?? 750}
            sizes="(max-width: 1024px) 100vw, 640px"
            placeholder={post.coverBlur ? "blur" : "empty"}
            blurDataURL={post.coverBlur ?? undefined}
            priority
            quality={75}
            className="w-full h-full min-h-[260px] object-cover"
          />
        ) : (
          <div className="h-full min-h-[260px] bg-primary p-8 lg:p-10 flex flex-col justify-end gap-2" aria-hidden="true">
            <span className="font-label text-label-sm uppercase text-accent">The MIYO Journal</span>
            {post.categoryName && <span className="font-headline text-headline-sm text-on-primary">{post.categoryName}</span>}
            {post.readingMinutes > 0 && <span className="font-body text-body-sm text-primary-container">{post.readingMinutes} min read</span>}
          </div>
        )}
      </div>
      <div className="lg:col-span-6 p-8 lg:p-10 flex flex-col justify-between gap-6">
        <div className="flex flex-col gap-3">
          <span className="font-label text-label-sm uppercase text-on-surface-variant">{post.categoryName ? `${post.categoryName} · Featured` : "Featured"}</span>
          <h2 className="font-headline text-headline-md-mobile lg:text-headline-sm text-on-surface [overflow-wrap:anywhere]">
            <Link href={href} className="after:absolute after:inset-0 after:content-[''] group-hover:underline focus-visible:outline-none">
              {post.title}
            </Link>
          </h2>
          {post.excerpt && <p className="font-body text-body-md text-on-surface-variant">{post.excerpt}</p>}
        </div>
        <div className="flex items-center justify-between gap-4 pt-4 border-t border-outline-variant font-body text-body-sm text-on-surface-variant">
          <span>{meta}</span>
          <span className="font-label text-label-md text-on-surface inline-flex items-center gap-1" aria-hidden="true">
            Read article <Icon name="arrow_forward" className="size-5 transition-transform duration-state-change group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </article>
  );
}

/** A labelled grid of cards for listing pages (category, tag, author, search), with an h2 so heading levels never skip. */
export function PostGrid({ posts, title, empty = "No articles yet.", base = "" }: { posts: CardPost[]; title: string; empty?: string; base?: string }) {
  return (
    <section className="bg-surface py-section" aria-labelledby="b-grid-title">
      <div className="max-w-7xl mx-auto px-5 xl:px-10">
        <h2 id="b-grid-title" className="font-headline text-headline-sm text-on-surface mb-8">
          {title}
        </h2>
        {posts.length ? (
          <ul role="list" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {posts.map((p) => (
              <li key={p.id}>
                <PostCard post={p} base={base} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-body text-body-md text-on-surface-variant max-w-2xl">{empty}</p>
        )}
      </div>
    </section>
  );
}
