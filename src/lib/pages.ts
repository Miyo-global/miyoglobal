/**
 * Indexable marketing pages (sitemap, llms.txt, lower-case redirects). All are App Router pages under src/app/(site) except /referrals,
 * which is still served from public/referrals.html. Job pages, hubs and blog URLs have their own sitemaps.
 *
 * `updated` (YYYY-MM-DD) is the sitemap lastmod and the WebPage dateModified. Bump it by hand when a page's visible content changes.
 * It is committed rather than read from git at build time: Vercel builds from a shallow clone, where git dates and file mtimes are
 * both the deploy date. `legal` pages are listed apart from the service pages in llms.txt.
 */
export const STATIC_PAGES: { path: string; label: string; summary: string; updated: string; legal?: true }[] = [
  { path: "/", label: "Home", summary: "Enterprise staffing in India and the UAE: GCC build-outs, technology talent, executive search and managed digital delivery.", updated: "2026-12-07" },
  { path: "/employers", label: "For employers", summary: "How MIYO Global hires: engagement models, process, India compliance and the services behind them.", updated: "2026-12-07" },
  { path: "/employers/permanent-hiring", label: "Permanent hiring", summary: "Direct hire for technology and functional roles, screened before submission.", updated: "2026-12-07" },
  { path: "/employers/contract-staffing", label: "Contract staffing", summary: "Contract, contract-to-hire and surge capacity, with backout management.", updated: "2026-12-07" },
  { path: "/employers/executive-search", label: "Executive search", summary: "CXOs and functional leaders who understand local operations and global standards.", updated: "2026-12-07" },
  { path: "/employers/gcc-build-out", label: "GCC build-out", summary: "Capability centres in India, from first leadership hires to Build-Operate-Transfer.", updated: "2026-12-07" },
  { path: "/employers/rpo", label: "Recruitment process outsourcing", summary: "High-volume and lateral hiring run as a managed recruitment engine.", updated: "2026-12-07" },
  { path: "/employers/global-hiring-eor", label: "Global hiring", summary: "Building a team in India or the UAE before setting up an entity.", updated: "2026-12-07" },
  { path: "/employers/request-talent", label: "Request talent", summary: "Send a structured hiring brief.", updated: "2026-12-07" },
  { path: "/digital-solutions", label: "Digital Solutions", summary: "Managed digital delivery: AI data services, localization in 120+ languages, trust and safety operations, and enterprise training.", updated: "2026-12-07" },
  { path: "/candidates", label: "For candidates", summary: "How MIYO Global works for candidates, with job search and CV registration.", updated: "2026-12-07" },
  { path: "/jobs", label: "Jobs", summary: "Open roles across India and the UAE.", updated: "2026-12-07" },
  { path: "/candidates/register", label: "Register your CV", summary: "Register interest and upload a CV.", updated: "2026-12-07" },
  { path: "/candidates/resources", label: "Career resources", summary: "CV, interview and safe-hiring guidance.", updated: "2026-12-07" },
  { path: "/industries", label: "Industries", summary: "The four industries MIYO Global hires for.", updated: "2026-12-07" },
  { path: "/industries/technology", label: "Technology", summary: "Technology staffing: cloud, data, AI and platform engineering.", updated: "2026-12-07" },
  { path: "/industries/gcc-captive-centres", label: "GCC & captive centres", summary: "Talent for global capability centres in India.", updated: "2026-12-07" },
  { path: "/industries/healthcare-life-sciences", label: "Healthcare & life sciences", summary: "Physicians, NPs and PAs, medical coders and clinical reviewers.", updated: "2026-12-07" },
  { path: "/industries/ai-data-localization", label: "AI data & localization", summary: "AI data services and localization in 120+ languages.", updated: "2026-12-07" },
  { path: "/locations", label: "Locations", summary: "Offices in Hyderabad and Ras Al Khaimah.", updated: "2026-12-07" },
  { path: "/locations/hyderabad", label: "Hyderabad", summary: "Operations HQ in Hyderabad, with delivery across Bangalore, Pune, Noida and Chennai.", updated: "2026-12-07" },
  { path: "/locations/ras-al-khaimah", label: "Ras Al Khaimah", summary: "UAE office at the RAK DAO Business Centre.", updated: "2026-12-07" },
  { path: "/insights", label: "Insights", summary: "Articles on GCC build-outs, technology staffing and digital delivery.", updated: "2026-12-07" },
  { path: "/case-studies", label: "Case Studies", summary: "Specialist teams deployed fast and held to measurable quality across healthcare, radiology, and AI data.", updated: "2026-12-07" },
  { path: "/about", label: "About", summary: "Enterprise staffing and digital delivery led by veteran operators with a compliance-backed engagement model.", updated: "2026-12-07" },
  { path: "/careers", label: "Careers", summary: "Careers at MIYO Global.", updated: "2026-12-07" },
  { path: "/contact", label: "Contact", summary: "Talk to MIYO Global about staffing solutions, GCC build-outs, or managed digital delivery.", updated: "2026-12-07" },
  { path: "/referrals", label: "Referrals", summary: "Refer a candidate for an open MIYO Global mandate.", updated: "2026-11-03" },
  { path: "/privacy-policy", label: "Privacy & Cookie Policy", summary: "How this website collects, uses, and protects information, including cookie practices.", updated: "2026-12-07", legal: true },
  { path: "/editorial-policy", label: "Editorial Policy", summary: "How blog articles are researched, written, reviewed, updated and corrected.", updated: "2026-12-07", legal: true },
  { path: "/terms", label: "Terms of Use", summary: "The terms that apply when you use the MIYO Global website.", updated: "2026-12-07", legal: true },
  { path: "/disclosure", label: "Disclosure", summary: "How commercial relationships are handled in published content.", updated: "2026-12-07", legal: true },
];

/** Service pages (path, name, one line), for llms.txt. */
export const SERVICES: [page: string, name: string, line: string][] = STATIC_PAGES.filter((p) => p.path.startsWith("/employers/") && p.path !== "/employers/request-talent")
  .concat(STATIC_PAGES.filter((p) => p.path === "/digital-solutions"))
  .map((p) => [p.path, p.label, p.summary]);

/** Pages still served as static HTML through a clean-URL rewrite in next.config.ts. */
export const REWRITTEN_PAGES = ["referrals"];

/** Every page name that ever had a public .html URL: /<name>.html redirects to /<name>. */
export const HTML_PAGE_NAMES = ["staffing-solutions", "digital-solutions", "case-studies", "referrals", "about", "contact", "privacy-policy", "editorial-policy", "terms", "disclosure"];
