import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { notFoundMetadata } from "@/components/not-found-view";
import { BlogSearch, ListingHero, TopicChips, journalCrumbs } from "@/components/blog-index";
import { PostGrid } from "@/components/post-card";
import { blogListingMetadata } from "@/lib/page-meta";
import { byCategoryId, categoriesWithPosts, countByCategory, getCategory } from "@/server/services/public";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = await getCategory((await params).slug);
  if (!c) return notFoundMetadata;
  return {
    ...blogListingMetadata(`/blog/category/${c.slug}`, `${c.name} articles | MIYO Global`, c.description || `Articles about ${c.name.toLowerCase()} from MIYO Global.`),
    ...((await countByCategory(c.id)) ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const c = await getCategory((await params).slug);
  if (!c) notFound();
  const [posts, cats] = await Promise.all([byCategoryId(c.id, 48), categoriesWithPosts()]);
  return (
    <>
      <ListingHero crumbs={journalCrumbs({ name: c.name, href: `/blog/category/${c.slug}` })} eyebrow="The MIYO Journal · Topic" title={c.name} lead={c.description || undefined} aside={<BlogSearch />}>
        <TopicChips cats={cats} active={c.slug} />
      </ListingHero>
      <PostGrid posts={posts} title={`${posts.length} article${posts.length === 1 ? "" : "s"} in ${c.name}`} />
    </>
  );
}
