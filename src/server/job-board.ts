import "server-only";
import { cache } from "react";
import { normalizeSheetJobs, sortNewest, type Job } from "@/lib/jobs";
import { atsLinked } from "./ats";
import { fetchJobs } from "./jobs";

export const SHOW_SAMPLE_JOBS = process.env.NEXT_PUBLIC_SHOW_SAMPLE_JOBS === "true";

export type Board = { jobs: Job[]; real: number; samples: number; live: boolean };

/** All roles for the public board: live sheet roles (real) plus, on staging only, the sample roles. */
export const getBoard = cache(async (): Promise<Board> => {
  const res = await fetchJobs();
  const real = res.ok ? normalizeSheetJobs(res.data.jobs ?? []) : [];
  // The env check is inlined at build time, so production bundles never include the sample file.
  // When the ATS is linked the board shows its real roles only.
  const samples = SHOW_SAMPLE_JOBS && !atsLinked() ? (await import("./sample-jobs")).SAMPLE_JOBS : [];
  return { jobs: sortNewest([...real, ...samples]), real: real.length, samples: samples.length, live: res.ok };
});

export async function getJob(slug: string): Promise<Job | null> {
  const { jobs } = await getBoard();
  return jobs.find((j) => j.slug === slug) ?? null;
}
