import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import type { StaffRole } from "../db/recruit-schema";
import { audit, type Q } from "./audit";
import { fail } from "./errors";
import { hits } from "./limits";

export type RecRole = StaffRole | "CANDIDATE" | "COMPANY";

export type Actor = {
  userId: string;
  email: string;
  name: string;
  role: RecRole;
  sessionId: string;
  /** COMPANY only, and only while the membership is ACTIVE. */
  company: { id: string; memberRole: "OWNER" | "MEMBER" } | null;
  requestId: string;
  ip: string;
  userAgent: string;
};

/** Every recruitment permission. A role not listed here for a capability does not have it. */
export const CAPABILITIES = {
  "desk.view": ["SUPERADMIN", "ADMIN", "MANAGER"],
  "jobs.create": ["SUPERADMIN", "ADMIN", "MANAGER"],
  "jobs.edit": ["SUPERADMIN", "ADMIN", "MANAGER"],
  "jobs.viewAll": ["SUPERADMIN", "ADMIN"],
  "jobs.assign": ["SUPERADMIN", "ADMIN"],
  "jobs.publish": ["SUPERADMIN", "ADMIN"],
  "applications.manage": ["SUPERADMIN", "ADMIN", "MANAGER"],
  "applications.viewAll": ["SUPERADMIN", "ADMIN"],
  "applications.export": ["SUPERADMIN", "ADMIN"],
  "companies.review": ["SUPERADMIN", "ADMIN"],
  "requirements.view": ["SUPERADMIN", "ADMIN", "MANAGER"],
  "requirements.manage": ["SUPERADMIN", "ADMIN"],
  "staff.manage": ["SUPERADMIN"],
  "audit.view": ["SUPERADMIN", "ADMIN"],
  "settings.manage": ["SUPERADMIN"],
  "candidate.self": ["CANDIDATE"],
  "company.self": ["COMPANY"],
} as const satisfies Record<string, readonly RecRole[]>;

export type Capability = keyof typeof CAPABILITIES;

export function can(actor: Pick<Actor, "role">, cap: Capability): boolean {
  return (CAPABILITIES[cap] as readonly string[] | undefined)?.includes(actor.role) ?? false;
}

export const isStaff = (role: string): role is StaffRole => role === "SUPERADMIN" || role === "ADMIN" || role === "MANAGER";

/**
 * Refusals are often raised inside a transaction that then rolls back. Writing them on a separate small pool keeps the
 * record and never waits for a connection that the open transaction itself is holding.
 */
const MAX_REFUSALS = 200;
let refusals: Q | undefined;
const refusalDb = () => (refusals ??= drizzle(new Pool({ connectionString: process.env.DATABASE_URL, max: 1, idleTimeoutMillis: 10_000 })) as unknown as Q);

/** Records the refusal, then throws. `hide` answers "not found" so the caller cannot tell that the record exists. */
export async function deny(actor: Actor, action: string, resource: string, resourceId = "", hide = false): Promise<never> {
  const q = refusalDb();
  // The log cannot be pruned, so one account may add at most this many refusals an hour. The last one says so.
  const n = await hits("refusal", actor.userId, 3600, q);
  if (n <= MAX_REFUSALS) await audit(q, actor, { action, resource, resourceId, outcome: "DENIED", metadata: n === MAX_REFUSALS ? { note: "Further refusals this hour are not recorded." } : {} });
  return hide ? fail("NOT_FOUND", "We could not find that.") : fail("FORBIDDEN", "You do not have permission to do that.");
}

export async function need(actor: Actor, cap: Capability, resource = cap.split(".")[0], resourceId = "") {
  if (!can(actor, cap)) await deny(actor, `permission.${cap}`, resource, resourceId);
}

/** The company of an active member. Never taken from the request. */
export async function needCompany(actor: Actor): Promise<{ id: string; memberRole: "OWNER" | "MEMBER" }> {
  await need(actor, "company.self", "company");
  return actor.company ?? fail("FORBIDDEN", "Your company access is not active yet.");
}
