import type { Metadata } from "next";
import { BLOG_NAME, SITE_NAME } from "./seo";

export type SitePage = { path: string; title: string; description: string; image: string; imageAlt: string; crumb?: string };

/** RSS autodiscovery. A page that sets a canonical replaces the whole `alternates` key, so it is set per page, not in a layout. */
export const FEED_ALTERNATE = { "application/rss+xml": [{ url: "/feed.xml", title: BLOG_NAME }] };

/** One English edition serves India and the UAE. Open Graph has no en_AE and en_IN would mark the site India-only, so the neutral default is declared. */
export const OG_LOCALE = "en_US";

/** Metadata for a marketing page: same shape the blog uses (canonical, Open Graph, Twitter card). */
export function pageMetadata({ path, title, description, image, imageAlt }: SitePage): Metadata {
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path, types: FEED_ALTERNATE },
    openGraph: { title, description, type: "website", url: path, siteName: SITE_NAME, locale: OG_LOCALE, images: [{ url: image, width: 1200, height: 630, alt: imageAlt, type: "image/webp" }] },
    twitter: { card: "summary_large_image", title, description, images: [{ url: image, alt: imageAlt }] },
  };
}

/** Blog index and listing pages (page N, category, tag, author): the same metadata with the shared blog share image. */
export const blogListingMetadata = (path: string, title: string, description: string) =>
  pageMetadata({ path, title, description, image: "/images/og/blog.webp", imageAlt: "MIYO Global team collaborating on an enterprise staffing and delivery plan" });
