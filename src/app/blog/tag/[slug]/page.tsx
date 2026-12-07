import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { notFoundMetadata } from "@/components/not-found-view";
import { ListingHero, journalCrumbs } from "@/components/blog-index";
import { PostGrid } from "@/components/post-card";
import { CtaSlab } from "@/components/ui";
import { blogListingMetadata } from "@/lib/page-meta";
import { byTagId, getTag, TAG_MIN_POSTS } from "@/server/services/public";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const t = await getTag((await params).slug);
  if (!t) return notFoundMetadata;
  // A tag with a single article is a title and one card: followed for discovery, not indexed, and left out of the sitemap.
  const thin = (await byTagId(t.id, TAG_MIN_POSTS)).length < TAG_MIN_POSTS;
  return {
    ...blogListingMetadata(`/blog/tag/${t.slug}`, `${t.name} | MIYO Global blog`, `Articles tagged ${t.name} from MIYO Global.`),
    ...(thin ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function TagPage({ params }: { params: Promise<{ slug: string }> }) {
  const t = await getTag((await params).slug);
  if (!t) notFound();
  const posts = await byTagId(t.id);
  return (
    <>
      <ListingHero crumbs={journalCrumbs({ name: t.name, href: `/blog/tag/${t.slug}` })} eyebrow="Journal · Tag" title={t.name} />
      <div className="wrap">
        <PostGrid posts={posts} title={`${posts.length} article${posts.length === 1 ? "" : "s"} tagged ${t.name}`} />
      </div>
      <CtaSlab />
    </>
  );
}
