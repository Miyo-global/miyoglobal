import type { Metadata } from "next";
import type { Faq } from "@/content/site";
import { FEED_ALTERNATE, OG_LOCALE } from "./page-meta";
import { ORG_ID, SITE_NAME, SITE_URL, WEBSITE_ID, siteGraph } from "./seo";

/**
 * Metadata and JSON-LD for the redesigned pages.
 * title: 50-60 chars, description: 140-158 chars (asserted by src/lib/meta.test.ts over every registered page).
 */
export type Crumb = { name: string; href: string };
export type PageDef = {
  path: string;
  title: string;
  description: string;
  /** Breadcrumb trail after Home; the last item is this page. */
  crumbs?: Crumb[];
  /** Short title and eyebrow printed on the generated OG image. */
  og?: { title: string; eyebrow?: string };
  noindex?: boolean;
  type?: "WebPage" | "AboutPage" | "ContactPage" | "CollectionPage" | "SearchResultsPage" | "ItemPage";
};

export const ogImageUrl = (title: string, eyebrow = "MIYO Global") => `/og?${new URLSearchParams({ t: title.slice(0, 90), e: eyebrow.slice(0, 40) }).toString()}`;

export function defineMeta(p: PageDef): Metadata {
  const image = ogImageUrl(p.og?.title ?? p.title.replace(/\s*[|—-]\s*MIYO Global$/, ""), p.og?.eyebrow);
  return {
    title: { absolute: p.title },
    description: p.description,
    alternates: { canonical: p.path, types: FEED_ALTERNATE },
    // Staging-wide noindex comes from the root layout; this only adds page-level noindex.
    ...(p.noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: { title: p.title, description: p.description, type: "website", url: p.path, siteName: SITE_NAME, locale: OG_LOCALE, images: [{ url: image, width: 1200, height: 630, alt: p.og?.title ?? p.title }] },
    twitter: { card: "summary_large_image", title: p.title, description: p.description, images: [{ url: image, alt: p.og?.title ?? p.title }] },
  };
}

const abs = (path: string) => (path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path}`);

export function breadcrumbNode(path: string, crumbs: Crumb[]) {
  return {
    "@type": "BreadcrumbList",
    "@id": `${abs(path)}#breadcrumb`,
    itemListElement: [{ name: "Home", href: "/" }, ...crumbs].map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: abs(c.href) })),
  };
}

export function faqNode(path: string, items: Faq[]) {
  return { "@type": "FAQPage", "@id": `${abs(path)}#faq`, mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) };
}

export function serviceNode(path: string, name: string, description: string, serviceType?: string) {
  return { "@type": "Service", "@id": `${abs(path)}#service`, name, description, serviceType: serviceType ?? name, url: abs(path), provider: { "@id": ORG_ID }, areaServed: [{ "@type": "Country", name: "India" }, { "@type": "Country", name: "United Arab Emirates" }] };
}

export function personNode(name: string, jobTitle: string, description: string, tie: "worksFor" | "affiliation" = "worksFor") {
  return { "@type": "Person", name, jobTitle, description, [tie]: { "@id": ORG_ID } };
}

/** WebSite + Organization + WebPage (+ BreadcrumbList on inner pages) + any extra nodes, as one @graph. */
export function pageGraph(p: PageDef, extra: Record<string, unknown>[] = []) {
  const url = abs(p.path);
  const crumbs = p.crumbs ?? [];
  return {
    "@context": "https://schema.org",
    "@graph": [
      ...siteGraph(),
      { "@type": p.type ?? "WebPage", "@id": `${url}#webpage`, url, name: p.title, description: p.description, isPartOf: { "@id": WEBSITE_ID }, publisher: { "@id": ORG_ID }, inLanguage: "en", ...(crumbs.length ? { breadcrumb: { "@id": `${url}#breadcrumb` } } : {}) },
      ...(crumbs.length ? [breadcrumbNode(p.path, crumbs)] : []),
      ...extra,
    ],
  };
}

/** Page metadata with the Studio-edited search title and description (Site content > page > Search & sharing). */
export function cmsMeta(p: PageDef, seo: { title: string; description: string }): Metadata {
  return defineMeta({ ...p, title: seo.title, description: seo.description });
}
