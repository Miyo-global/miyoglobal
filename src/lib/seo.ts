export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.miyoglobal.com").replace(/\/$/, "");
// Staging/beta set NEXT_PUBLIC_ENV; anything but "production" (or unset) keeps the site out of search engines.
export const NOINDEX = (process.env.NEXT_PUBLIC_ENV ?? "production") !== "production";
export const SITE_NAME = "MIYO Global";
/** The blog's one name: <title>, og:title, JSON-LD and the RSS channel all use it. */
export const BLOG_NAME = "MIYO Journal";
export const BLOG_TITLE = `${BLOG_NAME} | ${SITE_NAME}`;

export const FEED_CACHE = "public, s-maxage=60, must-revalidate";

// Every @id and url derives from NEXT_PUBLIC_SITE_URL, so staging graphs never mix hosts with production.
export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

const OFFICE_PLACES = [
  {
    "@type": "Place",
    name: "MIYO Global, Hyderabad (Operations HQ)",
    address: { "@type": "PostalAddress", streetAddress: "MIYO Global Office (Trendz Trinity), Plot No. 21, Madhapur, Gafoornagar", addressLocality: "Hyderabad", addressRegion: "Telangana", postalCode: "500081", addressCountry: "IN" },
  },
  {
    "@type": "Place",
    name: "Prime Assets Education & Training Ltd., Ras Al Khaimah",
    address: { "@type": "PostalAddress", streetAddress: "Office A, RAK DAO Business Centre, Al Riffa, Sheikh Mohammed Bin Zayed Road", addressLocality: "Ras Al Khaimah", addressCountry: "AE" },
  },
];

/** Shared WebSite + Organization nodes; reference the org elsewhere via { "@id": ORG_ID }. */
export function siteGraph() {
  return [
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      url: `${SITE_URL}/`,
      name: SITE_NAME,
      publisher: { "@id": ORG_ID },
      potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/jobs?q={search_term_string}` }, "query-input": "required name=search_term_string" },
    },
    {
      "@type": "Organization",
      "@id": ORG_ID,
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      // Real pixel size of public/images/logo-web.png.
      logo: { "@type": "ImageObject", url: `${SITE_URL}/images/logo-web.png`, width: 356, height: 192 },
      sameAs: ["https://www.linkedin.com/company/miyo-global"],
      address: OFFICE_PLACES[0].address,
      location: OFFICE_PLACES,
      contactPoint: { "@type": "ContactPoint", contactType: "sales", email: "staffing@miyoglobal.com", areaServed: ["IN", "AE"], availableLanguage: "en", url: `${SITE_URL}/contact` },
    },
  ];
}

export function absolute(path: string): string {
  return /^https?:\/\//i.test(path) ? path : `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Cut to at most `max` characters at a word boundary, never mid-word, without an ellipsis or trailing punctuation. */
function cutAtWord(text: string, max: number): string {
  const t = text.trim().replace(/\s+/g, " ");
  if (t.length <= max) return t;
  const head = t.slice(0, max + 1);
  const space = head.lastIndexOf(" ");
  const cut = space > 0 ? head.slice(0, space) : t.slice(0, max);
  return cut.replace(/[\s,;:|\u2013\u2014-]+$/, "");
}

/**
 * <title> for a post, at most 60 characters. The " | MIYO Global" suffix is added only when the whole title fits with it;
 * a longer title drops the suffix first and is then cut at a word boundary (never "What Is a GCC? I...").
 */
export function titleFor(metaTitle: string, title: string): string {
  const base = (metaTitle || title).trim().replace(/\s+/g, " ");
  if (!base) return "";
  const suffix = ` | ${SITE_NAME}`;
  if (!base.includes("|") && base.length + suffix.length <= 60) return base + suffix;
  return cutAtWord(base, 60);
}

export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

export function parseCustomJsonLd(raw: string): { ok: true; value: unknown } | { ok: false; error: string } {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return { ok: false, error: "Custom JSON-LD is not valid JSON" };
  }
  const items = Array.isArray(value) ? value : [value];
  for (const item of items) {
    if (!item || typeof item !== "object") return { ok: false, error: "Custom JSON-LD must be an object or array of objects" };
    const type = (item as Record<string, unknown>)["@type"];
    const types = Array.isArray(type) ? type : [type];
    if (types.some((t) => typeof t !== "string")) return { ok: false, error: "Custom JSON-LD needs a string @type" };
    if (types.includes("Product") || types.includes("Offer")) return { ok: false, error: "Product schema is not allowed" };
  }
  return { ok: true, value };
}

export function xmlEscape(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

export function xml(body: string, contentType = "application/xml"): Response {
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}`, {
    headers: { "Content-Type": `${contentType}; charset=utf-8`, "Cache-Control": FEED_CACHE },
  });
}
