import "server-only";
import { cache } from "react";
import type { Job } from "@/lib/jobs";
import { recruitOpen } from "./recruit/env";
import { publicJobs } from "./recruit/jobs";

export const SHOW_SAMPLE_JOBS = process.env.NEXT_PUBLIC_SHOW_SAMPLE_JOBS === "true";

export type Board = { jobs: Job[]; real: number; samples: number; live: boolean };

/** Every open role, straight from the recruitment database: publishing or closing a job shows on the next request. */
export const getBoard = cache(async (): Promise<Board> => {
  const real = recruitOpen()
    ? await publicJobs().catch((e) => {
        console.error("job board: could not read jobs", e instanceof Error ? e.name : "unknown");
        return null;
      })
    : null;
  // The env check is inlined at build time, so production bundles never include the sample file.
  const samples = SHOW_SAMPLE_JOBS ? (await import("./sample-jobs")).SAMPLE_JOBS : [];
  return { jobs: [...(real ?? []), ...samples], real: real?.length ?? 0, samples: samples.length, live: real !== null };
});
