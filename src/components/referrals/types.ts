import type { Block, CitySlug, Job, SectorSlug } from "@/lib/jobs";
import { sectorName } from "@/lib/jobs";

/** What the referral page sends to the browser for each open role. No hiring-manager data (getBoard's Job has none). */
export type Role = {
  id: string;
  /** The sheet's job reference (e.g. DM053). Sent as jobId, used in share links (?job=DM053). */
  ref: string;
  title: string;
  location: string;
  cities: CitySlug[];
  sector: SectorSlug;
  sectorName: string;
  summary: string;
  body: Block[];
  responsibilities: string[];
  requirements: string[];
  /** Plain-text description sent with the referral (max 5000 characters, the API's limit). */
  text: string;
  isSample: boolean;
  /** Can be referred or applied for. Sample roles are pickable only where they are shown (staging). */
  pickable: boolean;
  facts: string[];
};

export const MAX_DESCRIPTION = 5000;

function plainText(job: Job): string {
  const lines: string[] = [];
  for (const b of job.body) {
    if (b.kind === "ul") lines.push(...b.items.map((i) => `• ${i}`));
    else lines.push(b.text);
  }
  if (job.responsibilities.length) lines.push("Responsibilities", ...job.responsibilities.map((i) => `• ${i}`));
  if (job.requirements.length) lines.push("Requirements", ...job.requirements.map((i) => `• ${i}`));
  return lines.join("\n").slice(0, MAX_DESCRIPTION);
}

export function toRole(job: Job, samplesPickable = false): Role {
  return {
    id: job.id,
    ref: job.ref,
    title: job.title,
    location: job.location,
    cities: job.cities,
    sector: job.sector,
    sectorName: sectorName(job.sector),
    summary: job.summary,
    body: job.body,
    responsibilities: job.responsibilities,
    requirements: job.requirements,
    text: plainText(job),
    isSample: job.isSample,
    pickable: !job.isSample || samplesPickable,
    facts: job.facts ?? [],
  };
}
