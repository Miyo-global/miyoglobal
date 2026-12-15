import type { Metadata } from "next";
import Link from "next/link";
import { Crumbs } from "@/components/blog-index";
import { SITE_NAME } from "@/lib/seo";

export const notFoundMetadata: Metadata = {
  title: { absolute: `Page not found | ${SITE_NAME}` },
  robots: { index: false, follow: false },
};

/** 404 for unknown blog URLs (posts, categories, tags, authors, pages). */
export function NotFoundView() {
  return (
    <section className="bg-surface py-section-lg">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col gap-6">
        <Crumbs items={[{ name: "Home", href: "/" }, { name: "Blog", href: "/blog" }, { name: "Not found", href: "/blog#not-found" }]} />
        <span className="font-label text-label-sm uppercase text-on-surface-variant">Error 404</span>
        <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-on-surface max-w-3xl text-balance">This page is not here</h1>
        <p className="font-body text-body-lg text-on-surface-variant max-w-2xl">The article or listing you were looking for does not exist or has moved.</p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/blog" className="inline-flex items-center px-6 py-3 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90">
            Browse the blog
          </Link>
          <Link href="/" className="inline-flex items-center px-6 py-3 rounded-DEFAULT bg-surface text-on-surface border border-outline-variant font-label text-label-lg hover:bg-surface-container-low">
            Go to the home page
          </Link>
        </div>
      </div>
    </section>
  );
}
