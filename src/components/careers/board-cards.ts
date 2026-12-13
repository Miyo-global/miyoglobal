import type { BoardCard } from "@/components/careers/JobBoard";
import { cityName, postedLabel, sectorName, typeName, type Job } from "@/lib/jobs";

/** Board jobs as the cards JobBoard shows, on /careers and inside the candidate portal. */
export const toBoardCards = (jobs: Job[]): BoardCard[] =>
  jobs.map((j) => ({
    slug: j.slug,
    ref: j.ref,
    title: j.title,
    posted: j.postedAt ? postedLabel(j.postedAt) : null,
    department: j.department ?? sectorName(j.sector),
    location: j.location,
    cities: j.cities.map((slug) => ({ slug, name: cityName(slug) })),
    type: j.type === "not-stated" ? null : typeName(j.type),
    workMode: j.workMode ?? null,
    experience: j.experience ?? null,
    summary: j.summary,
  }));
