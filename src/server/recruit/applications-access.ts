import { eq } from "drizzle-orm";
import { db } from "../db";
import { recJobs } from "../db/recruit-schema";
import type { Q } from "./audit";
import { can, type Actor } from "./authz";

/** Admins see every application; a Manager only those for a job assigned to them now; a candidate only their own. */
export async function canSeeApplication(actor: Actor, app: { candidateId: string; jobId: string | null }, q: Q = db): Promise<boolean> {
  if (actor.role === "CANDIDATE") return app.candidateId === actor.userId;
  if (can(actor, "applications.viewAll")) return true;
  if (actor.role !== "MANAGER" || !app.jobId) return false;
  const [job] = await q.select({ managerId: recJobs.managerId }).from(recJobs).where(eq(recJobs.id, app.jobId));
  return job?.managerId === actor.userId;
}
