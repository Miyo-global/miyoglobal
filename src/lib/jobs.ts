/**
 * Job board model and pure helpers (no I/O, so they are unit-tested). Real roles come from the referral sheet
 * (src/server/jobs.ts); sample roles from src/server/sample-jobs.ts, only when NEXT_PUBLIC_SHOW_SAMPLE_JOBS=true.
 */
import { expLabel, workModeLabel } from "./portal";

export const SECTORS = [
  { slug: "technology", name: "Technology" },
  { slug: "gcc-captive-centres", name: "GCC & Captive Centres" },
  { slug: "healthcare-life-sciences", name: "Healthcare & Life Sciences" },
  { slug: "ai-data-localization", name: "AI Data & Localization" },
  { slug: "business-operations", name: "Business & Operations" },
] as const;
export type SectorSlug = (typeof SECTORS)[number]["slug"];

export const TYPES = [
  { slug: "permanent", name: "Permanent" },
  { slug: "contract", name: "Contract" },
  { slug: "contract-to-hire", name: "Contract-to-hire" },
] as const;
export type TypeSlug = (typeof TYPES)[number]["slug"] | "not-stated";

export const LEVELS = [
  { slug: "associate", name: "Associate" },
  { slug: "mid", name: "Mid-level" },
  { slug: "senior", name: "Senior" },
  { slug: "leadership", name: "Leadership" },
] as const;
export type LevelSlug = (typeof LEVELS)[number]["slug"] | "not-stated";

/** Cities used for filters and city hubs. Aliases fold spelling variants found in the sheet. */
export const CITIES = [
  { slug: "hyderabad", name: "Hyderabad", aliases: ["hyderabad"] },
  { slug: "bengaluru", name: "Bengaluru", aliases: ["bengaluru", "bangalore"] },
  { slug: "pune", name: "Pune", aliases: ["pune"] },
  { slug: "mumbai", name: "Mumbai", aliases: ["mumbai"] },
  { slug: "chennai", name: "Chennai", aliases: ["chennai"] },
  { slug: "noida", name: "Noida", aliases: ["noida"] },
  { slug: "kolkata", name: "Kolkata", aliases: ["kolkata"] },
  { slug: "ras-al-khaimah", name: "Ras Al Khaimah", aliases: ["ras al khaimah", "rak"] },
  { slug: "dubai", name: "Dubai", aliases: ["dubai"] },
  { slug: "remote", name: "Remote", aliases: ["remote", "offshore"] },
  { slug: "pan-india", name: "Pan India", aliases: ["pan india"] },
] as const;
export type CitySlug = (typeof CITIES)[number]["slug"];

export type Block = { kind: "p"; text: string } | { kind: "ul"; items: string[] } | { kind: "h"; text: string };

export type Job = {
  id: string;
  ref: string;
  slug: string;
  title: string;
  sector: SectorSlug;
  location: string;
  cities: CitySlug[];
  type: TypeSlug;
  level: LevelSlug;
  /** ISO date; null when the source does not record one (the sheet's createdDate is often empty). */
  postedAt: string | null;
  validThrough: string | null;
  summary: string;
  body: Block[];
  responsibilities: string[];
  requirements: string[];
  isSample: boolean;
  /** Which fields were derived from the title or description rather than stated by the source. */
  derived: ("sector" | "type" | "level")[];
  /** Stated by the ATS feed only (the sheet has none of these). */
  department?: string;
  workMode?: string;
  experience?: string;
  /** Short public facts (company, salary, deadline) for the job dialog. */
  facts?: string[];
};

export type RawSheetJob = { jobId?: unknown; role?: unknown; location?: unknown; description?: unknown; status?: unknown; createdDate?: unknown; contractType?: unknown; [k: string]: unknown };

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v)).trim();

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, " ")
    .replace(/[_\s-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+$/g, "");
}

export function cleanTitle(raw: string) {
  return raw
    .replace(/^role overview:\s*/i, "")
    .replace(/\s+_\s*/g, " – ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function cleanLocation(raw: string) {
  const s = raw.replace(/^location:\s*/i, "").replace(/\s*\/\s*/g, " / ").replace(/\s{2,}/g, " ").trim();
  return s || "Location not stated";
}

export function citiesOf(location: string): CitySlug[] {
  const l = location.toLowerCase();
  return CITIES.filter((c) => c.aliases.some((a) => new RegExp(`\\b${a}\\b`).test(l))).map((c) => c.slug);
}

const has = (re: RegExp, ...texts: string[]) => texts.some((t) => re.test(t));

/** Conservative sector from title (and description for clinical / data work). */
export function deriveSector(title: string, description = ""): SectorSlug {
  const t = title.toLowerCase();
  const d = description.toLowerCase();
  if (has(/\b(physician|clinical|radiolog|nurse|medical coder|pharma|healthcare|\bnp\b|\bpa\b)/, t)) return "healthcare-life-sciences";
  if (has(/\b(annotat|label(l)?ing|linguist|translat|locali[sz]ation|transcri|rlhf|data collection)/, t)) return "ai-data-localization";
  if (has(/\b(gcc|captive centre|captive center)\b/, t)) return "gcc-captive-centres";
  if (
    has(
      /\b(developer|engineer|architect|oracle|workday|sap|blue yonder|crm|flexcube|ormb|obma|qa|tester|test data|tdm|data|devops|cloud|full stack|backend|frontend|software|consultant|analyst|integration|reporting|sme|product)\b/,
      t,
    )
  )
    return "technology";
  if (has(/\b(developer|engineer|implementation)\b/, d.slice(0, 400))) return "technology";
  return "business-operations";
}

/** Employment type only when the text states it; otherwise "not-stated". */
export function deriveType(title: string, description = ""): TypeSlug {
  const text = `${title}\n${description}`.toLowerCase();
  if (/contract[- ]to[- ]hire|\bc2h\b/.test(text)) return "contract-to-hire";
  if (/\b(full[- ]time|permanent)\b/.test(text)) return "permanent";
  if (/\bcontract(ual)?\b/.test(text)) return "contract";
  return "not-stated";
}

/** The ATS states the contract type (permanent / contract / c2h); the sheet does not. Unknown values return null. */
export function statedType(contractType: unknown): TypeSlug | null {
  const t = str(contractType).toLowerCase().replace(/[\s_]+/g, "-");
  if (t === "permanent" || t === "contract") return t;
  if (t === "c2h" || t === "contract-to-hire") return "contract-to-hire";
  return null;
}

/** Seniority from words in the title only. */
export function deriveLevel(title: string): LevelSlug {
  const t = title.toLowerCase();
  if (/\b(director|vp|vice president|head|chief|cxo|cto|cfo|ceo)\b/.test(t)) return "leadership";
  if (/\b(lead|senior|sr\.?|manager|architect|principal|specialist)\b/.test(t)) return "senior";
  if (/\b(executive|associate|junior|jr\.?|trainee|intern)\b/.test(t)) return "associate";
  return "not-stated";
}

/** Splits free-text descriptions into paragraphs, headings and bullet lists. */
export function parseBody(text: string): Block[] {
  const lines = text.replace(/\r/g, "").split("\n").map((l) => l.trim());
  const blocks: Block[] = [];
  let para: string[] = [];
  let list: string[] | null = null;
  const flushPara = () => {
    if (para.length) blocks.push({ kind: "p", text: para.join(" ") });
    para = [];
  };
  const flushList = () => {
    if (list?.length) blocks.push({ kind: "ul", items: list });
    list = null;
  };
  for (const line of lines) {
    if (!line) {
      flushPara();
      continue;
    }
    const bullet = line.match(/^(?:[•●▪◦\-*–]|\d+[.)])\s+(.*)$/);
    if (bullet) {
      flushPara();
      list ??= [];
      list.push(bullet[1]);
      continue;
    }
    if (list && /^[a-z(]/.test(line)) {
      list[list.length - 1] += ` ${line}`;
      continue;
    }
    flushList();
    if (line.length < 60 && /:$|^(who we need|what you'?ll do|who we'?re looking for|responsibilities|requirements|personal skills|job description|skills|qualifications|about the role|key responsibilities)/i.test(line)) {
      flushPara();
      blocks.push({ kind: "h", text: line.replace(/:$/, "") });
      continue;
    }
    // A sentence wrapped across lines in the sheet continues the paragraph.
    para.push(line);
  }
  flushPara();
  flushList();
  return blocks;
}

export function summaryOf(blocks: Block[], max = 220) {
  const first = blocks.find((b) => b.kind === "p") ?? blocks.find((b) => b.kind === "ul");
  const text = first ? (first.kind === "ul" ? first.items.join("; ") : first.text) : "";
  if (text.length <= max) return text;
  return `${text.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

function isoDate(v: string): string | null {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

/** Normalises sheet rows into Jobs. Closed rows are dropped; refs keep the sheet's jobId; slugs are unique. */
export function normalizeSheetJobs(rows: RawSheetJob[]): Job[] {
  const seen = new Map<string, number>();
  const out: Job[] = [];
  for (const row of rows) {
    const status = str(row.status).toLowerCase();
    if (status && status !== "open") continue;
    const ref = str(row.jobId) || "MIYO";
    const title = cleanTitle(str(row.role));
    if (!title) continue;
    const description = str(row.description);
    const body = parseBody(description);
    const base = `${slugify(title)}-${slugify(ref)}`;
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    const location = cleanLocation(str(row.location));
    const stated = statedType(row.contractType);
    const type = stated ?? deriveType(title, description);
    const level = deriveLevel(title);
    const department = str(row.department);
    const workMode = workModeLabel(str(row.workMode));
    const experience = expLabel(num(row.expMin), num(row.expMax));
    out.push({
      id: `${ref}-${n}`,
      ref,
      slug: n > 1 ? `${base}-${n}` : base,
      title,
      sector: deriveSector(title, description),
      location,
      cities: citiesOf(location),
      type,
      level,
      postedAt: isoDate(str(row.createdDate)),
      validThrough: null,
      summary: summaryOf(body) || title,
      body,
      responsibilities: [],
      requirements: [],
      isSample: false,
      ...(department ? { department } : {}),
      ...(workMode ? { workMode } : {}),
      ...(experience ? { experience } : {}),
      derived: ["sector", ...(stated || type === "not-stated" ? [] : (["type"] as const)), ...(level === "not-stated" ? [] : (["level"] as const))],
    });
  }
  return out;
}

const refNumber = (ref: string) => Number(ref.replace(/\D/g, "")) || 0;

/** Newest first: by posted date when known, otherwise by the sheet's numeric job reference. Real roles before samples. */
export function sortNewest(jobs: Job[]): Job[] {
  return [...jobs].sort((a, b) => {
    if (a.isSample !== b.isSample) return a.isSample ? 1 : -1;
    if (a.postedAt && b.postedAt && a.postedAt !== b.postedAt) return a.postedAt < b.postedAt ? 1 : -1;
    return refNumber(b.ref) - refNumber(a.ref);
  });
}

export type JobFilters = { q?: string; sector?: string; location?: string; type?: string; level?: string; sort?: "newest" | "relevance"; page?: number };

export const PAGE_SIZE = 12;

/** Sector and city hubs are indexable (and in the jobs sitemap) only with at least this many real roles (spec 11.7). */
export const MIN_REAL_FOR_HUB = 3;

function score(job: Job, terms: string[]) {
  let s = 0;
  const title = job.title.toLowerCase();
  const text = `${job.summary} ${job.location}`.toLowerCase();
  for (const t of terms) {
    if (title.includes(t)) s += 3;
    else if (text.includes(t)) s += 1;
    else return -1;
  }
  return s;
}

export function filterJobs(jobs: Job[], f: JobFilters): Job[] {
  const terms = (f.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const matched = jobs
    .filter((j) => !f.sector || j.sector === f.sector)
    .filter((j) => !f.location || j.cities.includes(f.location as CitySlug))
    .filter((j) => !f.type || j.type === f.type)
    .filter((j) => !f.level || j.level === f.level)
    .map((j) => ({ j, s: terms.length ? score(j, terms) : 0 }))
    .filter((x) => x.s >= 0);
  if (f.sort === "relevance" && terms.length) return matched.sort((a, b) => b.s - a.s).map((x) => x.j);
  return sortNewest(matched.map((x) => x.j));
}

export function paginate<T>(items: T[], page = 1, size = PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pages);
  return { items: items.slice((current - 1) * size, current * size), page: current, pages, total: items.length };
}

export function countBy<K extends string>(jobs: Job[], key: (j: Job) => K | K[]): Map<K, number> {
  const m = new Map<K, number>();
  for (const j of jobs) for (const k of ([] as K[]).concat(key(j))) m.set(k, (m.get(k) ?? 0) + 1);
  return m;
}

export function similarJobs(jobs: Job[], job: Job, n = 3): Job[] {
  return sortNewest(jobs.filter((j) => j.slug !== job.slug && j.sector === job.sector)).slice(0, n);
}

export const sectorName = (slug: string) => SECTORS.find((s) => s.slug === slug)?.name ?? "Other";
export const typeName = (slug: string) => TYPES.find((s) => s.slug === slug)?.name ?? "Not stated";
export const levelName = (slug: string) => LEVELS.find((s) => s.slug === slug)?.name ?? "Not stated";
export const cityName = (slug: string) => CITIES.find((s) => s.slug === slug)?.name ?? slug;

export function postedLabel(iso: string | null) {
  if (!iso) return "Date not listed";
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** Parses /jobs search params into filters, dropping unknown values. */
export function parseFilters(sp: Record<string, string | string[] | undefined>): JobFilters {
  const one = (k: string) => {
    const v = sp[k];
    return (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
  };
  const pick = <T extends { slug: string }>(list: readonly T[], v?: string) => (v && list.some((x) => x.slug === v) ? v : undefined);
  return {
    q: one("q")?.slice(0, 80),
    sector: pick(SECTORS, one("sector")),
    location: pick(CITIES, one("location")),
    type: pick(TYPES, one("type")),
    level: pick(LEVELS, one("level")),
    sort: one("sort") === "relevance" ? "relevance" : "newest",
    page: Number(one("page")) || 1,
  };
}

export function filtersToQuery(f: JobFilters, patch: Partial<JobFilters> = {}) {
  const merged = { ...f, ...patch };
  const qs = new URLSearchParams();
  for (const k of ["q", "sector", "location", "type", "level"] as const) if (merged[k]) qs.set(k, String(merged[k]));
  if (merged.sort === "relevance") qs.set("sort", "relevance");
  if (merged.page && merged.page > 1) qs.set("page", String(merged.page));
  const s = qs.toString();
  return s ? `?${s}` : "";
}
