import type { PageDef } from "@/lib/meta";

/**
 * Authored copy for /insights, /insights/salary-guide and the restyled blog (MIYO Journal).
 * No statistics or claims here: facts live in src/content/site.ts, sample salary figures in src/content/salary-sample.ts.
 */

export const INSIGHTS_META: PageDef = {
  path: "/insights",
  title: "Insights on GCCs, Tech Staffing and Hiring | MIYO Global",
  description: "Guides on GCC build-outs, technology staffing and digital delivery in India and the UAE, written by the MIYO Global team, plus a sample salary guide module.",
  crumbs: [{ name: "Insights", href: "/insights" }],
  og: { title: "Insights on GCCs, technology staffing and hiring", eyebrow: "Insights" },
  type: "CollectionPage",
};

export const SALARY_META: PageDef = {
  path: "/insights/salary-guide",
  title: "Salary Guide (Sample Module) for India and UAE | MIYO Global",
  description: "A salary guide module for India and UAE roles: pick a role and city, read the quartile bar, check your pay. Every figure is illustrative sample data for now.",
  crumbs: [
    { name: "Insights", href: "/insights" },
    { name: "Salary guide", href: "/insights/salary-guide" },
  ],
  og: { title: "Salary guide: sample module", eyebrow: "Insights" },
  noindex: true,
};

export const INSIGHTS_COPY = {
  eyebrow: "Insights",
  title: { before: "Notes from the ", em: "hiring floor." },
  lead: "Practical guides on GCC build-outs, technology staffing and digital delivery in India and the UAE, written by the people who do the work.",
  featuredLabel: "Featured",
  latestTitle: "Latest from the journal",
  filterLabel: "Filter by topic",
  all: "All topics",
  journalLink: "Open the full journal",
  empty: {
    title: "The first articles are in edit.",
    text: "The journal publishes when a piece is ready, not on a schedule. Until then, the salary guide module and the employer pages are the best places to start.",
  },
  toolEyebrow: "Tool",
  toolTitle: "Salary guide",
  toolText: "Pick a role and a city, read the quartile bar, and see where a figure sits. The module is built; the numbers in it are sample data until a real dataset is published.",
  toolLink: "Open the salary guide",
  cta: {
    title: "Planning a team rather than reading about one?",
    text: "Start with a pilot role, a managed pod, or a GCC conversation. We come back with a plan and ramp-up timelines.",
  },
};

export const JOURNAL_COPY = {
  eyebrow: "MIYO Journal",
  title: { before: "Straight answers on building ", em: "global teams." },
  lead: "Practical guides on GCC build-outs, technology staffing and digital delivery, written by the people who do the work.",
  searchLabel: "Search articles",
  latest: "Latest articles",
  empty: "New articles are in edit. Check back soon, or start with the insights hub.",
};

export const SALARY_COPY = {
  eyebrow: "Insights · Salary guide",
  title: { before: "Where does your pay ", em: "sit?" },
  lead: "Choose a role and a city to see a lower quartile, median and upper quartile, then check any annual figure against them.",
  howTitle: "How to read this module",
  how: [
    { term: "Lower quartile", text: "A quarter of the range sits below this figure." },
    { term: "Median", text: "The midpoint: half below, half above." },
    { term: "Upper quartile", text: "A quarter of the range sits above this figure." },
  ],
  methodTitle: "About these numbers",
  method:
    "MIYO Global has not published salary research. The figures in this module are generated from round, made-up numbers so the tool can be reviewed: one median per role, a simple multiplier per city, and quartiles at fixed ratios. They are shown in INR per annum for Indian cities and AED per annum for the UAE. Do not use them to set or negotiate pay.",
  cta: {
    title: "Need a real benchmark for a role?",
    text: "Tell us the role, location and level. We come back with a plan and ramp-up timelines for the hire.",
  },
};
