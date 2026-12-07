/**
 * Indexable marketing pages (sitemap, llms.txt, lower-case redirects). All are App Router pages under src/app/(site).
 * Blog URLs have their own sitemap.
 *
 * `updated` (YYYY-MM-DD) is the sitemap lastmod and the WebPage dateModified. Bump it by hand when a page's visible content changes.
 * It is committed rather than read from git at build time: Vercel builds from a shallow clone, where git dates and file mtimes are
 * both the deploy date. `legal` pages are listed apart from the service pages in llms.txt.
 */
export const STATIC_PAGES: { path: string; label: string; summary: string; updated: string; legal?: true }[] = [
  { path: "/", label: "Home", summary: "Enterprise staffing in India and the UAE: GCC build-outs, technology talent, executive search and managed digital delivery.", updated: "2026-12-07" },
  { path: "/staffing-solutions", label: "Staffing Solutions", summary: "GCC build-outs, technology and executive staffing, high-volume hiring and healthcare staffing across India and the UAE, with India labour-law compliance.", updated: "2026-12-07" },
  { path: "/digital-solutions", label: "Digital Solutions", summary: "Managed digital delivery: AI data services, localization in 120+ languages, trust and safety operations, and enterprise training.", updated: "2026-12-07" },
  { path: "/case-studies", label: "Case Studies", summary: "Specialist teams deployed fast and held to measurable quality across healthcare, radiology, and AI data.", updated: "2026-12-07" },
  { path: "/apply", label: "Apply", summary: "Browse open roles and apply to MIYO Global with your CV.", updated: "2026-12-07" },
  { path: "/referrals", label: "Referrals", summary: "Refer a candidate for an open MIYO Global mandate.", updated: "2026-12-07" },
  { path: "/about", label: "About", summary: "Enterprise staffing and digital delivery led by veteran operators with a compliance-backed engagement model.", updated: "2026-12-07" },
  { path: "/contact", label: "Contact", summary: "Talk to MIYO Global about staffing solutions, GCC build-outs, or managed digital delivery.", updated: "2026-12-07" },
  { path: "/privacy-policy", label: "Privacy & Cookie Policy", summary: "How this website collects, uses, and protects information, including cookie practices.", updated: "2026-12-07", legal: true },
  { path: "/editorial-policy", label: "Editorial Policy", summary: "How blog articles are researched, written, reviewed, updated and corrected.", updated: "2026-12-07", legal: true },
  { path: "/terms", label: "Terms of Use", summary: "The terms that apply when you use the MIYO Global website.", updated: "2026-12-07", legal: true },
  { path: "/disclosure", label: "Disclosure", summary: "How commercial relationships are handled in published content.", updated: "2026-12-07", legal: true },
];

/** Service pages (path, name, one line), for llms.txt. */
export const SERVICES: [page: string, name: string, line: string][] = STATIC_PAGES.filter((p) => p.path === "/staffing-solutions" || p.path === "/digital-solutions").map((p) => [p.path, p.label, p.summary]);

/** Pages still served as static HTML through a clean-URL rewrite in next.config.ts. None left: /referrals is an App Router page. */
export const REWRITTEN_PAGES: string[] = [];

/** Every page name that ever had a public .html URL: /<name>.html redirects to /<name>. */
export const HTML_PAGE_NAMES = ["staffing-solutions", "digital-solutions", "case-studies", "referrals", "about", "contact", "privacy-policy", "editorial-policy", "terms", "disclosure"];
