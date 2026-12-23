import { db } from "../db";
import { recAuditEvents } from "../db/recruit-schema";
import type { Actor } from "./authz";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type Q = typeof db | Tx;

/** Who did it, when no signed-in actor exists (a failed sign-in, a seed or an import). */
export type AuditSource = Pick<Actor, "requestId" | "ip" | "userAgent"> & { userId: string | null; email: string; role: string };

export type AuditEvent = {
  action: string;
  resource: string;
  resourceId?: string;
  outcome?: "SUCCESS" | "FAILURE" | "DENIED";
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  /** Record which fields changed but not their values (personal data). */
  namesOnly?: boolean;
  metadata?: Record<string, unknown>;
};

const SECRET = /password|otp|token|secret|backup|recovery|cookie|session_?key|^data$|^bytes$/i;

function scrub(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(scrub);
  if (v instanceof Date) return v.toISOString();
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, SECRET.test(k) ? "[redacted]" : scrub(x)]));
  return v;
}

/** The fields that differ, with only their old and new values. */
export function diff(before: Record<string, unknown> | null | undefined, after: Record<string, unknown> | null | undefined) {
  const b = (scrub(before ?? {}) ?? {}) as Record<string, unknown>;
  const a = (scrub(after ?? {}) ?? {}) as Record<string, unknown>;
  const fields = [...new Set([...Object.keys(b), ...Object.keys(a)])].filter((k) => JSON.stringify(b[k]) !== JSON.stringify(a[k])).sort();
  const pick = (o: Record<string, unknown>) => Object.fromEntries(fields.filter((k) => k in o).map((k) => [k, o[k]]));
  return { fields, before: pick(b), after: pick(a) };
}

/** Writes one event. Pass the transaction of the change it describes: if this insert fails, the change rolls back. */
export async function audit(q: Q, who: Actor | AuditSource, e: AuditEvent) {
  const d = diff(e.before, e.after);
  await q.insert(recAuditEvents).values({
    actorId: who.userId,
    actorLabel: who.email,
    actorRole: who.role,
    action: e.action,
    resourceType: e.resource,
    // Refused requests can carry any text as an ID. Keep it storable, so the refusal is always recorded.
    resourceId: (e.resourceId ?? "").replaceAll("\u0000", "").slice(0, 100),
    outcome: e.outcome ?? "SUCCESS",
    requestId: who.requestId,
    changedFields: d.fields,
    before: e.before && !e.namesOnly ? d.before : null,
    after: e.after && !e.namesOnly ? d.after : null,
    metadata: scrub({ ...(who.ip ? { ip: who.ip } : {}), ...(who.userAgent ? { userAgent: who.userAgent.slice(0, 200) } : {}), ...e.metadata }) as Record<string, unknown>,
  });
}
