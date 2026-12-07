import type { Block, Job } from "@/lib/jobs";
import { ORG_ID, SITE_URL } from "@/lib/seo";

const UAE = new Set(["ras-al-khaimah", "dubai"]);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function blocksToHtml(blocks: Block[]) {
  return blocks.map((b) => (b.kind === "p" ? `<p>${esc(b.text)}</p>` : b.kind === "h" ? `<h3>${esc(b.text)}</h3>` : `<ul>${b.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`)).join("");
}

const EMPLOYMENT: Partial<Record<Job["type"], string>> = { permanent: "FULL_TIME", contract: "CONTRACTOR", "contract-to-hire": "CONTRACTOR" };

/**
 * JobPosting for a real role only. Returns null for sample roles (never marked up) and for roles without a posted
 * date (datePosted is required, and the sheet's createdDate is often empty). No baseSalary: no real figure exists.
 */
export function jobPostingNode(job: Job, cityName: (slug: string) => string) {
  if (job.isSample || !job.postedAt) return null;
  const places = job.cities.filter((c) => c !== "remote" && c !== "pan-india");
  const remote = job.cities.includes("remote");
  const country = (c?: string) => (c && UAE.has(c) ? "AE" : "IN");
  const jobLocation = places.length
    ? places.map((c) => ({ "@type": "Place", address: { "@type": "PostalAddress", addressLocality: cityName(c), addressCountry: country(c) } }))
    : remote
      ? undefined
      : [{ "@type": "Place", address: { "@type": "PostalAddress", addressLocality: job.location, addressCountry: "IN" } }];
  const html = [blocksToHtml(job.body), job.responsibilities.length ? `<h3>Responsibilities</h3><ul>${job.responsibilities.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>` : "", job.requirements.length ? `<h3>Requirements</h3><ul>${job.requirements.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>` : ""].join("");
  const url = `${SITE_URL}/jobs/${job.slug}`;
  return {
    "@type": "JobPosting",
    "@id": `${url}#job`,
    url,
    title: job.title,
    description: html || `<p>${esc(job.summary)}</p>`,
    datePosted: job.postedAt,
    ...(job.validThrough ? { validThrough: job.validThrough } : {}),
    ...(EMPLOYMENT[job.type] ? { employmentType: EMPLOYMENT[job.type] } : {}),
    hiringOrganization: { "@id": ORG_ID },
    ...(jobLocation ? { jobLocation } : {}),
    ...(remote ? { jobLocationType: "TELECOMMUTE", applicantLocationRequirements: { "@type": "Country", name: places.some((c) => UAE.has(c)) ? "United Arab Emirates" : "India" } } : {}),
    identifier: { "@type": "PropertyValue", name: "MIYO Global", value: job.ref },
    directApply: true,
  };
}
