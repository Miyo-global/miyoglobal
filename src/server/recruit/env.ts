/**
 * Fail-closed gate for the recruitment platform. It runs only against a database on this list, so a deployment that is
 * pointed at the production, beta or CMS database by mistake keeps recruitment closed instead of writing there.
 */
type Env = Record<string, string | undefined>;

/** Neon project "miyoglobal-recruitment-staging". Endpoint ids are identifiers, not credentials. */
const STAGING_ENDPOINTS = ["ep-spring-bar-blnfg12f"];
const LOCAL = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
const STAGING_SITES = new Set(["staging.miyoglobal.com"]);

function hostOf(url: string | undefined): string {
  try {
    const u = new URL(url ?? "");
    // pg lets ?host= override the address, so a URL that has one is never trusted.
    return u.searchParams.has("host") || u.searchParams.has("hostaddr") ? "" : u.hostname.toLowerCase();
  } catch {
    return "";
  }
}

const isLocal = (host: string) => LOCAL.has(host) || host.endsWith(".localhost");

export function databaseAllowed(url: string | undefined): boolean {
  const host = hostOf(url);
  if (LOCAL.has(host)) return true;
  if (!host.endsWith(".neon.tech")) return false;
  return STAGING_ENDPOINTS.includes(host.split(".")[0].replace(/-pooler$/, ""));
}

/** Names (never values) of the settings that keep recruitment closed. Empty means open. */
export function recruitProblems(env: Env = process.env): string[] {
  const out: string[] = [];
  if (env.NEXT_PUBLIC_ENV !== "staging") out.push("NEXT_PUBLIC_ENV");
  if (!databaseAllowed(env.DATABASE_URL)) out.push("DATABASE_URL");
  if (env.DATABASE_URL_UNPOOLED && !databaseAllowed(env.DATABASE_URL_UNPOOLED)) out.push("DATABASE_URL_UNPOOLED");
  const site = hostOf(env.NEXT_PUBLIC_SITE_URL);
  if (!STAGING_SITES.has(site) && !isLocal(site)) out.push("NEXT_PUBLIC_SITE_URL");
  if ((env.BETTER_AUTH_SECRET ?? "").length < 32) out.push("BETTER_AUTH_SECRET");
  return out;
}

export const recruitOpen = () => recruitProblems().length === 0;

export function assertRecruitOpen() {
  const problems = recruitProblems();
  if (problems.length) throw new Error(`Recruitment is closed: check ${problems.join(", ")}`);
}

/** Staging mail goes only to these addresses or @domains. Unset means no mail leaves at all. */
export function mailAllowed(to: string, env: Env = process.env): boolean {
  const email = to.trim().toLowerCase();
  return (env.STAGING_EMAIL_ALLOWLIST ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .some((rule) => (rule.startsWith("@") ? email.endsWith(rule) : email === rule));
}
