import { testDatabase } from "./test-env";
import { createHmac } from "node:crypto";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { and, desc, eq, sql } from "drizzle-orm";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "../db";
import * as t from "../db/recruit-schema";
import { user as studioUser } from "../db/auth-schema";
import * as apps from "./applications";
import { diff } from "./audit";
import type { Actor } from "./authz";
import { bootstrapSuperadmin } from "./bootstrap";
import * as co from "./companies";
import { dashboard, searchAudit } from "./desk";
import { openDocument, sniff } from "./documents";
import { databaseAllowed, mailAllowed, recruitProblems } from "./env";
import * as id from "./identity";
import * as jobs from "./jobs";
import * as staff from "./staff";

const PDF = { name: "cv.pdf", bytes: new TextEncoder().encode("%PDF-1.4\nhello\n%%EOF\n") };
const PNG = { name: "gst.png", bytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]) };
const LONG = "Build and run payment services for an enterprise client in Hyderabad.";
const JOB = { title: "Platform Engineer", description: LONG, location: "Hyderabad", sector: "technology" };
const key = () => crypto.randomUUID();

describe("pure guards", () => {
  it("allows only the staging or a local database", () => {
    expect(databaseAllowed("postgres://u:p@ep-spring-bar-blnfg12f-pooler.c-17.us-east-1.aws.neon.tech/neondb")).toBe(true);
    expect(databaseAllowed("postgres://u:p@localhost:5432/x")).toBe(true);
    for (const bad of ["postgres://u:p@ep-other-12345.us-east-1.aws.neon.tech/staging", "postgres://u:p@ep-spring-bar-blnfg12f.evil.test/x", "postgres://u:p@localhost/x?host=ep-prod.neon.tech", "", undefined]) expect(databaseAllowed(bad)).toBe(false);
  });
  it("closes when any setting points at production", () => {
    const ok = { NEXT_PUBLIC_ENV: "staging", DATABASE_URL: "postgres://localhost/x", NEXT_PUBLIC_SITE_URL: "https://staging.miyoglobal.com", BETTER_AUTH_SECRET: "x".repeat(32) };
    expect(recruitProblems(ok)).toEqual([]);
    expect(recruitProblems({ ...ok, NEXT_PUBLIC_ENV: undefined })).toEqual(["NEXT_PUBLIC_ENV"]);
    expect(recruitProblems({ ...ok, NEXT_PUBLIC_SITE_URL: "https://www.miyoglobal.com" })).toEqual(["NEXT_PUBLIC_SITE_URL"]);
    expect(recruitProblems({ ...ok, DATABASE_URL_UNPOOLED: "postgres://ep-prod.neon.tech/x" })).toEqual(["DATABASE_URL_UNPOOLED"]);
  });
  it("mails only allowlisted addresses", () => {
    const env = { STAGING_EMAIL_ALLOWLIST: "me@x.test, @y.test" };
    expect([mailAllowed("ME@x.test", env), mailAllowed("a@y.test", env), mailAllowed("a@evily.test", env), mailAllowed("me@x.test", {})]).toEqual([true, true, false, false]);
  });
  it("reads file types from bytes, not names", () => {
    expect(sniff(PDF.bytes)?.ext).toBe("pdf");
    expect(sniff(new TextEncoder().encode("PK\u0003\u0004 just a zip"))).toBeNull();
    expect(sniff(new TextEncoder().encode("<script>"))).toBeNull();
  });
  it("audit diff keeps changed values and hides secrets", () => {
    expect(diff({ a: 1, b: 2, token: "x" }, { a: 1, b: 3, token: "y" })).toEqual({ fields: ["b"], before: { b: 2 }, after: { b: 3 } });
  });
  it("only redirects inside the person's own area", () => {
    expect(id.safeNext("/apply?job=DM1", "CANDIDATE")).toBe("/apply?job=DM1");
    for (const bad of ["//evil.test", "https://evil.test", "/\\evil.test", "/miyodesk/dashboard", "/candidate/../miyodesk", 5]) expect(id.safeNext(bad, "CANDIDATE")).toBe("/candidate/dashboard");
  });
});

describe.skipIf(!testDatabase)("recruitment on a real database", () => {
  const mail: { to: string; text: string }[] = [];
  let mailUp = true;
  let superadmin: Actor, admin: Actor, manager: Actor, other: Actor, cand: Actor, cand2: Actor, acme: Actor, globex: Actor;

  /** A browser: keeps cookies between calls. */
  class Browser {
    jar = new Map<string, string>();
    ip = `10.0.0.${Math.floor(Math.random() * 250)}`;
    info(): id.RequestInfo {
      return { headers: new Headers({ cookie: [...this.jar].map(([k, v]) => `${k}=${v}`).join("; ") }), requestId: key(), ip: this.ip, userAgent: "vitest" };
    }
  }
  const lastCode = (to: string) => /code is (\d{6})/.exec(mail.filter((m) => m.to === to && /code is/.test(m.text)).at(-1)!.text)![1];
  const freeCooldown = () => db.delete(t.recRateLimits);

  /** nextCookies() cannot write outside a request, so tests sign the newest session's cookie the way the library does. */
  async function adopt(b: Browser, email: string) {
    const [s] = await db.select({ token: t.recSessions.token }).from(t.recSessions).innerJoin(t.recUsers, eq(t.recUsers.id, t.recSessions.userId)).where(eq(t.recUsers.email, email)).orderBy(desc(t.recSessions.createdAt)).limit(1);
    const sig = createHmac("sha256", process.env.BETTER_AUTH_SECRET!).update(s.token).digest("base64");
    b.jar.set("miyo-recruit.session_token", encodeURIComponent(`${s.token}.${sig}`));
  }
  async function signIn(kind: id.LoginKind, email: string) {
    await freeCooldown();
    const b = new Browser();
    await id.requestCode(kind, email, b.info());
    await id.verifyCode(kind, email, lastCode(email), b.info());
    await adopt(b, email);
    return b;
  }
  async function actorOf(b: Browser): Promise<Actor> {
    const s = await id.sessionState(b.info());
    if (s.state !== "ok") throw new Error(`state ${s.state}`);
    return s.actor;
  }
  function totp(base32: string) {
    const bits = [...base32.replace(/=+$/, "")].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
    const secret = Buffer.from(bits.match(/.{8}/g)!.map((x) => parseInt(x, 2)));
    const step = Buffer.alloc(8);
    step.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
    const h = createHmac("sha1", secret).update(step).digest();
    const o = h[19] & 15;
    return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
  }
  async function enrol(email: string) {
    const b = await signIn("staff", email);
    const setup = await id.startMfa(b.info());
    await id.verifyMfa(totp(setup.key), b.info());
    await adopt(b, email);
    return { b, setup };
  }
  const inviteToken = (to: string) => /token=([\w-]+)/.exec(mail.filter((m) => m.to === to && m.text.includes("token=")).at(-1)!.text)![1];
  async function hire(email: string, role: "ADMIN" | "MANAGER") {
    await staff.inviteStaff(superadmin, { email, name: email.split("@")[0], role });
    await staff.acceptInvitation(inviteToken(email), new Browser().info());
    return actorOf((await enrol(email)).b);
  }
  const audits = (where: Partial<{ action: string; resourceId: string; outcome: "SUCCESS" | "DENIED" | "FAILURE" }>) =>
    db.select().from(t.recAuditEvents).where(and(where.action ? eq(t.recAuditEvents.action, where.action) : undefined, where.resourceId ? eq(t.recAuditEvents.resourceId, where.resourceId) : undefined, where.outcome ? eq(t.recAuditEvents.outcome, where.outcome) : undefined)).orderBy(desc(t.recAuditEvents.seq));
  async function published(by = admin, managerId?: string) {
    const j = await jobs.createJob(by, JOB, { managerId });
    return jobs.moveJob(admin, j.id, "publish", j.version);
  }
  const apply = (a: Actor, job: string, over: Record<string, unknown> = {}, file: typeof PDF | null = PDF) => apps.submitApplication(a, { job, name: "Asha Rao", phone: "+91 98765 43210", location: "Pune", consent: "yes", submissionKey: key(), ...over }, file);

  beforeAll(async () => {
    const pool = new Pool({ connectionString: testDatabase! });
    await pool.query("drop schema public cascade; create schema public; drop schema if exists drizzle cascade");
    await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
    await pool.end();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
      if (!mailUp) return new Response("", { status: 500 });
      const b = JSON.parse(String(init.body));
      mail.push({ to: b.to[0].email_address.address, text: b.textbody });
      return new Response("{}", { status: 201 });
    });
    expect((await bootstrapSuperadmin("root@miyo.test")).ok).toBe(true);
    await staff.acceptInvitation(inviteToken("root@miyo.test"), new Browser().info());
    superadmin = await actorOf((await enrol("root@miyo.test")).b);
    admin = await hire("admin@miyo.test", "ADMIN");
    manager = await hire("manager@miyo.test", "MANAGER");
    other = await hire("other@miyo.test", "MANAGER");
    cand = await actorOf(await signIn("candidate", "asha@people.test"));
    cand2 = await actorOf(await signIn("candidate", "ravi@people.test"));
    acme = await actorOf(await signIn("company", "owner@acme.test"));
    globex = await actorOf(await signIn("company", "owner@globex.test"));
  }, 60_000);
  afterAll(() => vi.unstubAllGlobals());

  describe("identity", () => {
    it("keeps recruitment accounts out of Studio's user table", async () => {
      expect(await db.select().from(studioUser)).toEqual([]);
    });
    it("bootstrap is idempotent, promotes nobody and refuses unlisted addresses", async () => {
      expect((await bootstrapSuperadmin("root@miyo.test")).message).toMatch(/already exists/);
      expect((await bootstrapSuperadmin("someone@else.test")).ok).toBe(false);
      expect((await db.select().from(t.recStaff).where(eq(t.recStaff.role, "SUPERADMIN"))).length).toBe(1);
    });
    it("codes are single use, limited and never stored readable", async () => {
      await freeCooldown();
      const b = new Browser();
      await id.requestCode("candidate", "asha@people.test", b.info());
      const c = lastCode("asha@people.test");
      expect((await db.select().from(t.recVerifications)).some((v) => v.value.startsWith(c))).toBe(false);
      await expect(id.requestCode("candidate", "asha@people.test", b.info())).rejects.toMatchObject({ code: "RATE_LIMITED" });
      await id.verifyCode("candidate", "asha@people.test", c, b.info());
      await expect(id.verifyCode("candidate", "asha@people.test", c, b.info())).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
      await id.requestCode("candidate", "ravi@people.test", b.info());
      const good = lastCode("ravi@people.test");
      const wrong = good === "000000" ? "000001" : "000000";
      for (let i = 0; i < 5; i++) await expect(id.verifyCode("candidate", "ravi@people.test", wrong, b.info())).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
      await expect(id.verifyCode("candidate", "ravi@people.test", good, b.info())).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    });
    it("a stranger cannot lock someone out, and the limit is recorded once", async () => {
      await freeCooldown();
      const stranger = new Browser(), owner = new Browser();
      stranger.ip = "203.0.113.9";
      owner.ip = "198.51.100.7";
      for (let i = 0; i < 12; i++) await expect(id.verifyCode("candidate", "asha@people.test", "000000", stranger.info())).rejects.toThrow();
      expect((await audits({ action: "auth.rate_limited" })).filter((e) => e.actorLabel === "asha@people.test").length).toBe(1);
      await id.requestCode("candidate", "asha@people.test", owner.info());
      await expect(id.verifyCode("candidate", "asha@people.test", lastCode("asha@people.test"), owner.info())).resolves.toEqual({ role: "candidate" });
    });
    it("an expired code does not work", async () => {
      await freeCooldown();
      const b = new Browser();
      await id.requestCode("candidate", "asha@people.test", b.info());
      await db.update(t.recVerifications).set({ expiresAt: new Date(Date.now() - 1000) });
      await expect(id.verifyCode("candidate", "asha@people.test", lastCode("asha@people.test"), b.info())).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    });
    it("the MIYO Desk tab gives an ordinary person nothing and does not say so", async () => {
      await freeCooldown();
      const n = mail.length;
      await expect(id.requestCode("staff", "asha@people.test", new Browser().info())).resolves.toEqual({ email: "asha@people.test" });
      expect(mail.length).toBe(n);
      await freeCooldown();
      await id.requestCode("candidate", "asha@people.test", new Browser().info());
      await expect(id.verifyCode("staff", "asha@people.test", lastCode("asha@people.test"), new Browser().info())).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    });
    it("staff without the authenticator step have no access, and a recovery code works once", async () => {
      const setup = (await db.select().from(t.recTwoFactors)).length;
      expect(setup).toBe(4);
      const invited = "temp@miyo.test";
      await staff.inviteStaff(superadmin, { email: invited, name: "Temp Person", role: "MANAGER" });
      await staff.acceptInvitation(inviteToken(invited), new Browser().info());
      await expect(staff.acceptInvitation(inviteToken(invited), new Browser().info())).rejects.toMatchObject({ code: "GONE" });
      const { setup: s } = await enrol(invited);
      const b = await signIn("staff", invited);
      expect(await id.sessionState(b.info())).toMatchObject({ state: "mfa", enrolled: true });
      await expect(id.verifyMfa("000000", b.info())).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
      await expect(id.startMfa(b.info())).rejects.toMatchObject({ code: "CONFLICT" });
      await id.verifyMfa(s.recoveryCodes[0], b.info());
      expect((await actorOf(b)).role).toBe("MANAGER");
      const b2 = await signIn("staff", invited);
      await expect(id.verifyMfa(s.recoveryCodes[0], b2.info())).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    });
    it("suspension and role changes end sessions at once", async () => {
      const b = (await enrolExisting("temp@miyo.test"));
      const temp = await actorOf(b);
      await staff.setStaffSuspended(superadmin, temp.userId, true);
      expect((await id.sessionState(b.info())).state).toBe("none");
      await freeCooldown();
      const n = mail.length;
      await id.requestCode("staff", "temp@miyo.test", new Browser().info());
      expect(mail.length).toBe(n);
      await staff.setStaffSuspended(superadmin, temp.userId, false);
      const b2 = await enrolExisting("temp@miyo.test");
      await staff.changeStaffRole(superadmin, temp.userId, "ADMIN");
      expect((await id.sessionState(b2.info())).state).toBe("none");
      await staff.resetStaffMfa(superadmin, temp.userId);
      expect(await id.sessionState((await signIn("staff", "temp@miyo.test")).info())).toMatchObject({ state: "mfa", enrolled: false });
    });
    async function enrolExisting(email: string) {
      const b = await signIn("staff", email);
      const [u] = await db.select().from(t.recUsers).where(eq(t.recUsers.email, email));
      await db.update(t.recSessions).set({ mfaAt: new Date() }).where(eq(t.recSessions.userId, u.id));
      return b;
    }
    it("expired and forged sessions are refused", async () => {
      const b = await signIn("candidate", "asha@people.test");
      await db.update(t.recSessions).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(t.recSessions.userId, cand.userId));
      expect((await id.sessionState(b.info())).state).toBe("none");
      const forged = new Browser();
      forged.jar.set("miyo-recruit.session_token", "anything.signature");
      expect((await id.sessionState(forged.info())).state).toBe("none");
      expect((await id.sessionState(new Browser().info())).state).toBe("none");
    });
    it("a failed email is reported and a personal address cannot open a company", async () => {
      await freeCooldown();
      mailUp = false;
      await expect(id.requestCode("candidate", "asha@people.test", new Browser().info())).rejects.toMatchObject({ code: "UNAVAILABLE" });
      mailUp = true;
      await expect(id.requestCode("company", "x@gmail.com", new Browser().info())).rejects.toMatchObject({ code: "INVALID" });
    });
  });

  describe("staff management", () => {
    it("only the Superadmin manages staff, and cannot create another or lose the last", async () => {
      for (const a of [admin, manager, cand, acme]) {
        await expect(staff.inviteStaff(a, { email: "x@miyo.test", name: "Xx", role: "ADMIN" })).rejects.toMatchObject({ code: "FORBIDDEN" });
        await expect(staff.changeStaffRole(a, manager.userId, "ADMIN")).rejects.toMatchObject({ code: "FORBIDDEN" });
        await expect(staff.setStaffSuspended(a, superadmin.userId, true)).rejects.toMatchObject({ code: "FORBIDDEN" });
        await expect(staff.listStaff(a)).rejects.toMatchObject({ code: "FORBIDDEN" });
      }
      await expect(staff.inviteStaff(superadmin, { email: "x@miyo.test", name: "Xx", role: "SUPERADMIN" })).rejects.toMatchObject({ code: "INVALID" });
      await expect(staff.setStaffSuspended(superadmin, superadmin.userId, true)).rejects.toMatchObject({ code: "CONFLICT" });
      await expect(staff.inviteStaff(superadmin, { email: "asha@people.test", name: "Asha", role: "ADMIN" })).rejects.toMatchObject({ code: "CONFLICT" });
    });
  });

  describe("jobs", () => {
    it("a manager drafts and submits but cannot publish, close, archive or assign", async () => {
      const j = await jobs.createJob(manager, JOB, { managerId: other.userId });
      expect(j.managerId).toBe(manager.userId);
      await jobs.moveJob(manager, j.id, "submit", 1);
      for (const m of ["publish", "archive", "close", "reject"] as const) await expect(jobs.moveJob(manager, j.id, m, 2, "x")).rejects.toMatchObject({ code: "FORBIDDEN" });
      await expect(jobs.assignJob(manager, j.id, other.userId)).rejects.toMatchObject({ code: "FORBIDDEN" });
      expect((await jobs.publicJobs()).some((p) => p.id === j.id)).toBe(false);
      await jobs.moveJob(admin, j.id, "publish", 2);
      expect((await jobs.publicJobs()).some((p) => p.id === j.id)).toBe(true);
      expect((await audits({ action: "job.publish", resourceId: j.id, outcome: "DENIED" })).length).toBe(1);
    });
    it("a manager cannot see or touch an unassigned job, or assign it to themselves", async () => {
      const j = await published(admin, other.userId);
      await expect(jobs.getJob(manager, j.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
      await expect(jobs.updateJob(manager, j.id, j.version, JOB)).rejects.toMatchObject({ code: "NOT_FOUND" });
      await expect(jobs.duplicateJob(manager, j.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
      await expect(jobs.assignJob(manager, j.id, manager.userId)).rejects.toMatchObject({ code: "FORBIDDEN" });
      expect((await jobs.listJobs(manager, { managerId: other.userId })).rows.some((r) => r.id === j.id)).toBe(false);
    });
    it("a manager's edit to a published job waits; the public version changes only on approval, with before and after in the audit", async () => {
      const j = await published(admin, manager.userId);
      const changed = { ...JOB, description: `${LONG} Now with on-call duty.` };
      expect(await jobs.updateJob(manager, j.id, j.version, changed)).toEqual({ result: "pending" });
      const live = async () => JSON.stringify((await jobs.publicJobs()).find((p) => p.id === j.id));
      expect(await live()).not.toContain("on-call");
      const rev = (await jobs.getJob(admin, j.id)).revisions.find((r) => r.status === "PENDING")!;
      await expect(jobs.decideRevision(manager, rev.id, true)).rejects.toMatchObject({ code: "FORBIDDEN" });
      await jobs.decideRevision(admin, rev.id, true);
      expect(await live()).toContain("on-call");
      const [e] = await audits({ action: "job.revision_submit", resourceId: j.id });
      expect(e).toMatchObject({ actorId: manager.userId, actorRole: "MANAGER", changedFields: ["description"], before: { description: LONG }, after: { description: changed.description } });
    });
    it("an approval covers only the text the Admin saw, not a newer change", async () => {
      const j = await published(admin, manager.userId);
      const pending = async () => (await jobs.getJob(admin, j.id)).revisions.find((r) => r.status === "PENDING")!;
      await jobs.updateJob(manager, j.id, j.version, { ...JOB, title: "Harmless" });
      const seen = await pending();
      await jobs.updateJob(manager, j.id, j.version, { ...JOB, title: "Pay to apply" });
      await expect(jobs.decideRevision(admin, seen.id, true)).rejects.toMatchObject({ code: "CONFLICT" });
      expect((await jobs.publicJobs()).find((p) => p.id === j.id)?.title).toBe(JOB.title);
      expect((await pending()).content.title).toBe("Pay to apply");
    });
    it("stale edits and stale revisions are refused", async () => {
      const j = await published(admin, manager.userId);
      await jobs.updateJob(manager, j.id, j.version, { ...JOB, title: "Manager title" });
      await jobs.updateJob(admin, j.id, j.version, { ...JOB, title: "Admin title" });
      await expect(jobs.updateJob(admin, j.id, j.version, JOB)).rejects.toMatchObject({ code: "CONFLICT" });
      const rev = (await jobs.getJob(admin, j.id)).revisions.find((r) => r.status === "PENDING")!;
      await expect(jobs.decideRevision(admin, rev.id, true)).rejects.toMatchObject({ code: "CONFLICT" });
      const race = await Promise.allSettled([1, 2, 3].map((n) => jobs.updateJob(admin, j.id, j.version + 1, { ...JOB, title: `Race ${n}` })));
      expect(race.filter((r) => r.status === "fulfilled").length).toBe(1);
    });
    it("hides private salary and company, rejects unknown fields", async () => {
      const j = await jobs.createJob(admin, { ...JOB, companyName: "Secret Client", salaryMin: 100, salaryMax: 987654 }, { internalNotes: "backfill for X" });
      const p = JSON.stringify(jobs.toPublicJob(j));
      for (const s of ["Secret Client", "987654", "backfill"]) expect(p).not.toContain(s);
      await expect(jobs.createJob(admin, { ...JOB, status: "PUBLISHED" })).rejects.toMatchObject({ code: "INVALID" });
    });
    it("candidates and companies cannot use the desk", async () => {
      for (const a of [cand, acme]) {
        await expect(jobs.listJobs(a)).rejects.toMatchObject({ code: "FORBIDDEN" });
        await expect(jobs.createJob(a, JOB)).rejects.toMatchObject({ code: "FORBIDDEN" });
        await expect(dashboard(a)).rejects.toMatchObject({ code: "FORBIDDEN" });
        await expect(apps.listApplications(a)).rejects.toMatchObject({ code: "FORBIDDEN" });
      }
    });
    it("imports public jobs once, with a dry run and a report", async () => {
      const who = { userId: null, email: "import", role: "SYSTEM", requestId: "r", ip: "", userAgent: "" };
      const row = { ...jobs.toPublicJob(await jobs.createJob(admin, JOB)), ref: "DM901", slug: "x-dm901" };
      const rows = [row, row, { ...row, ref: "bad ref!", slug: "b" }];
      expect(await jobs.importJobs(who, rows, false)).toMatchObject({ created: [], duplicates: ["DM901"], valid: 1 });
      expect(await jobs.importJobs(who, rows, true)).toMatchObject({ created: ["DM901"], invalid: [{ ref: "bad ref!" }] });
      expect(await jobs.importJobs(who, rows, true)).toMatchObject({ created: [], skipped: ["DM901"] });
      expect((await jobs.publicJobs()).filter((p) => p.ref === "DM901").length).toBe(1);
    });
  });

  describe("applications", () => {
    it("saves once under retries and races, with reference, history and email from the session", async () => {
      const j = await published(admin, manager.userId);
      const k = key();
      const input = { submissionKey: k, email: "forged@evil.test", candidateId: cand2.userId };
      const all = await Promise.all([1, 2, 3].map(() => apply(cand, j.ref, input)));
      expect(new Set(all.map((r) => r.ref)).size).toBe(1);
      await expect(apply(cand, j.ref)).rejects.toMatchObject({ code: "CONFLICT" });
      const { app, history } = await apps.myApplication(cand, all[0].id);
      expect(app).toMatchObject({ email: "asha@people.test", status: "SUBMITTED", candidateId: cand.userId });
      expect(history.length).toBe(1);
    });
    it("keeps candidates, their files and recruiter notes apart", async () => {
      const j = await published(admin, manager.userId);
      const a = await apply(cand, j.ref);
      const { app } = await apps.myApplication(cand, a.id);
      await expect(apps.myApplication(cand2, a.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
      await expect(apps.withdrawApplication(cand2, a.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
      for (const x of [cand2, other, acme]) await expect(openDocument(x, app.documentId)).rejects.toMatchObject({ code: "NOT_FOUND" });
      expect((await openDocument(cand, app.documentId)).mimeType).toBe("application/pdf");
      expect((await openDocument(manager, app.documentId)).size).toBe(PDF.bytes.length);
      await apps.setApplicationStatus(manager, a.id, "SUBMITTED", "UNDER_REVIEW", "salary too high");
      expect(JSON.stringify(await apps.myApplication(cand, a.id))).not.toContain("salary too high");
      await expect(apps.setApplicationStatus(admin, a.id, "SUBMITTED", "REJECTED")).rejects.toMatchObject({ code: "CONFLICT" });
      await expect(apps.setApplicationStatus(other, a.id, "UNDER_REVIEW", "REJECTED")).rejects.toMatchObject({ code: "NOT_FOUND" });
      await expect(apps.getApplication(other, a.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
      await expect(apps.exportApplications(manager)).rejects.toMatchObject({ code: "FORBIDDEN" });
      expect((await apps.listCandidates(other)).total).toBe(0);
      await jobs.assignJob(admin, j.id, other.userId);
      await expect(openDocument(manager, app.documentId)).rejects.toMatchObject({ code: "NOT_FOUND" });
    });
    it("refuses drafts, closed, archived and expired jobs, and bad files", async () => {
      const draft = await jobs.createJob(admin, JOB);
      const closed = await published();
      await jobs.moveJob(admin, closed.id, "close", closed.version);
      const archived = await published();
      await jobs.moveJob(admin, archived.id, "archive", archived.version);
      const expired = await published();
      await db.update(t.recJobs).set({ content: { ...expired.content, deadline: "2020-01-01" } }).where(eq(t.recJobs.id, expired.id));
      for (const j of [draft, closed, archived, expired]) await expect(apply(cand, j.ref)).rejects.toMatchObject({ code: "GONE" });
      const open = (await published()).ref;
      const fresh = { ...cand2 };
      await expect(apply(fresh, open, {}, { name: "cv.pdf", bytes: new TextEncoder().encode("MZ not a pdf") })).rejects.toMatchObject({ code: "INVALID" });
      await expect(apply(fresh, open, {}, { name: "cv.pdf", bytes: new Uint8Array(3 * 1024 * 1024 + 1) })).rejects.toMatchObject({ code: "INVALID" });
      await expect(apply(fresh, open, { consent: "" })).rejects.toMatchObject({ code: "INVALID" });
      await expect(apply(fresh, open, {}, null)).rejects.toMatchObject({ code: "INVALID" });
      expect(await apps.myApplications(cand2)).toEqual([]);
    });
    it("accepts a general CV without a role", async () => {
      const a = await apply(cand2, "");
      expect(a.jobTitle).toBeNull();
      expect((await apps.listApplications(manager)).rows.some((r) => r.id === a.id)).toBe(false);
    });
    it("deletes a replaced CV unless an application still needs it", async () => {
      const mine = async () => (await db.select({ id: t.recDocuments.id }).from(t.recDocuments).where(eq(t.recDocuments.ownerId, cand2.userId))).length;
      const before = await mine();
      await apps.saveCv(cand2, PDF);
      await apps.saveCv(cand2, PDF);
      expect(await mine()).toBe(before + 1);
      await apps.removeCv(cand2);
      expect(await mine()).toBe(before);
    });
    it("a storage failure saves nothing at all", async () => {
      const j = await published();
      await db.execute(sql`alter table rec_documents add constraint no_space check (size < 0) not valid`);
      await expect(apply(cand2, j.ref)).rejects.toThrow();
      await db.execute(sql`alter table rec_documents drop constraint no_space`);
      expect((await apps.myApplications(cand2)).some((x) => x.jobRef === j.ref)).toBe(false);
    });
    it("CSV export neutralises formulas", async () => {
      await apply(cand2, (await published()).ref, { location: "=1+1" });
      expect(await apps.exportApplications(admin)).toContain(`"'=1+1"`);
    });
  });

  describe("companies", () => {
    const COMPANY = { legalName: "Acme Private Limited", displayName: "Acme", country: "IN", city: "Pune" };
    const BRIEF = { title: "Data Engineer", openings: 2, location: "Pune", description: LONG };
    const again = async (a: Actor) => actorOf(await signIn("company", a.email));

    it("runs onboarding, verification, brief, job, consented shortlist and feedback, isolated from other companies", async () => {
      await expect(co.myCompany(acme)).rejects.toMatchObject({ code: "FORBIDDEN" });
      const c = await co.registerCompany(acme, COMPANY);
      acme = await again(acme);
      await co.registerCompany(globex, { ...COMPANY, displayName: "Globex", legalName: "Globex LLP" });
      globex = await again(globex);

      // Same domain: a request, not access.
      const joiner = await actorOf(await signIn("company", "new@acme.test"));
      await expect(co.registerCompany(joiner, COMPANY)).rejects.toMatchObject({ code: "CONFLICT" });
      await co.requestToJoin(joiner);
      expect((await again(joiner)).company).toBeNull();
      const m = (await co.myCompany(acme)).members.find((x) => x.status === "REQUESTED")!;
      await expect(co.decideMember(globex, m.id, "ACTIVE")).rejects.toMatchObject({ code: "NOT_FOUND" });
      await expect(co.decideMember(joiner, m.id, "ACTIVE")).rejects.toMatchObject({ code: "NOT_FOUND" });
      await co.decideMember(acme, m.id, "ACTIVE");
      const member = await again(joiner);
      expect(member.company).toEqual({ id: c.id, memberRole: "MEMBER" });
      await expect(co.updateCompany(member, 1, COMPANY)).rejects.toMatchObject({ code: "FORBIDDEN" });

      // Brief needs a verified company; rejection can be resubmitted.
      const brief = await co.saveRequirement(acme, null, 0, BRIEF);
      await expect(co.submitRequirement(acme, brief.id)).rejects.toMatchObject({ code: "CONFLICT" });
      const docs = { registrationType: "GSTIN", registrationNumber: "27AAAAA0000A1Z5" };
      await co.submitVerification(acme, docs, [PNG]);
      const latest = async () => (await co.getCompany(admin, c.id)).cases[0].id;
      await expect(co.decideVerification(manager, await latest(), true)).rejects.toMatchObject({ code: "FORBIDDEN" });
      await co.decideVerification(admin, await latest(), false, "Blurry scan");
      await co.submitVerification(acme, docs, [PNG]);
      await co.decideVerification(admin, await latest(), true);
      const doc = (await co.getCompany(admin, c.id)).documents[0].id;
      for (const x of [globex, manager, cand]) await expect(openDocument(x, doc)).rejects.toMatchObject({ code: "NOT_FOUND" });
      await openDocument(acme, doc);

      await co.submitRequirement(acme, brief.id);
      await expect(co.saveRequirement(acme, brief.id, 2, BRIEF)).rejects.toMatchObject({ code: "CONFLICT" });
      await expect(co.getRequirement(globex, brief.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
      await expect(co.getRequirement(manager, brief.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
      await expect(co.decideRequirement(manager, brief.id, "ACCEPTED")).rejects.toMatchObject({ code: "FORBIDDEN" });
      expect((await jobs.publicJobs()).some((p) => p.title === "Data Engineer")).toBe(false);
      await co.decideRequirement(admin, brief.id, "ACCEPTED");
      await co.assignRequirement(admin, brief.id, manager.userId);
      expect((await co.listRequirements(manager)).total).toBe(1);
      expect((await co.listRequirements(other)).total).toBe(0);

      const j = await jobs.createJob(manager, { ...JOB, title: "Data Engineer" }, { requirementId: brief.id, internalNotes: "margin 20%" });
      expect(j.companyId).toBe(c.id);
      await expect(jobs.createJob(other, JOB, { requirementId: brief.id })).rejects.toMatchObject({ code: "NOT_FOUND" });
      expect(await co.companyJobs(acme)).toEqual([]);
      await jobs.moveJob(admin, j.id, "publish", 1);
      expect(JSON.stringify(await co.companyJobs(acme))).not.toContain("margin");
      expect(await co.companyJobs(globex)).toEqual([]);

      const a = await apply(cand, j.ref);
      await apps.setApplicationStatus(manager, a.id, "SUBMITTED", "SHORTLISTED", "secret note");
      await expect(co.shareCandidate(admin, a.id)).rejects.toMatchObject({ code: "CONFLICT" });
      await apps.setShareConsent(cand, a.id, true);
      await expect(co.shareCandidate(manager, a.id)).rejects.toMatchObject({ code: "FORBIDDEN" });
      await co.shareCandidate(admin, a.id, "Strong pipelines background");
      // The requirement stays with one manager while its job moves to another.
      await jobs.assignJob(admin, j.id, other.userId);
      expect(await co.getRequirement(manager, brief.id)).toMatchObject({ jobs: [], shortlist: [] });
      await co.assignRequirement(admin, brief.id, other.userId);
      await jobs.assignJob(admin, j.id, manager.userId);
      await expect(jobs.duplicateJob(manager, j.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
      const seen = await co.getRequirement(acme, brief.id);
      expect(seen.shortlist.length).toBe(1);
      for (const s of ["secret note", "asha@people.test", "98765"]) expect(JSON.stringify(seen)).not.toContain(s);
      const item = seen.shortlist[0];
      await openDocument(acme, item.documentId);
      await expect(openDocument(globex, item.documentId)).rejects.toMatchObject({ code: "NOT_FOUND" });
      await co.giveFeedback(acme, item.id, { decision: "INTERVIEW", comment: "Tuesday" });
      await expect(co.giveFeedback(globex, item.id, { decision: "DECLINE" })).rejects.toMatchObject({ code: "NOT_FOUND" });

      await apps.setShareConsent(cand, a.id, false);
      expect((await co.getRequirement(acme, brief.id)).shortlist).toEqual([]);
      await expect(openDocument(acme, item.documentId)).rejects.toMatchObject({ code: "NOT_FOUND" });
    });
  });

  describe("audit", () => {
    it("is readable by Admin and Superadmin only", async () => {
      expect((await searchAudit(superadmin)).rows.length).toBeGreaterThan(0);
      expect((await searchAudit(admin, { action: "job.create", role: "MANAGER" })).rows.every((r) => r.actorRole === "MANAGER")).toBe(true);
      for (const a of [manager, cand, acme]) await expect(searchAudit(a)).rejects.toMatchObject({ code: "FORBIDDEN" });
    });
    it("cannot be changed, deleted or truncated", async () => {
      const refused = { cause: expect.objectContaining({ message: expect.stringContaining("append-only") }) };
      await expect(db.update(t.recAuditEvents).set({ actorLabel: "nobody" })).rejects.toMatchObject(refused);
      await expect(db.delete(t.recAuditEvents)).rejects.toMatchObject(refused);
      await expect(db.execute(sql`truncate rec_audit_events`)).rejects.toMatchObject(refused);
    });
    it("a change whose audit event fails does not happen", async () => {
      const j = await jobs.createJob(admin, JOB);
      await db.execute(sql`alter table rec_audit_events add constraint broken check (action <> 'job.publish') not valid`);
      await expect(jobs.moveJob(admin, j.id, "publish", 1)).rejects.toThrow();
      await db.execute(sql`alter table rec_audit_events drop constraint broken`);
      expect((await jobs.getJob(admin, j.id)).job.status).toBe("DRAFT");
    });
    it("never holds codes, tokens or recovery codes", async () => {
      const all = JSON.stringify(await db.select().from(t.recAuditEvents));
      for (const m of mail) {
        const s = /code is (\d{6})/.exec(m.text)?.[1] ?? /token=([\w-]+)/.exec(m.text)?.[1];
        if (s && s.length > 6) expect(all).not.toContain(s);
      }
      expect(all).not.toMatch(/"(otp|token|secret)"/);
    });
    it("records refusals with hostile IDs, but one account cannot flood the log", async () => {
      const n = async () => (await audits({ outcome: "DENIED" })).filter((e) => e.actorId === globex.userId).length;
      const before = await n();
      await expect(staff.revokeInvitation(globex, "a\u0000b")).rejects.toMatchObject({ code: "FORBIDDEN" });
      await expect(openDocument(globex, "x".repeat(9000))).rejects.toMatchObject({ code: "NOT_FOUND" });
      expect(await n()).toBe(before + 2);
      await db.update(t.recRateLimits).set({ count: 500 });
      await expect(openDocument(globex, "again")).rejects.toMatchObject({ code: "NOT_FOUND" });
      expect(await n()).toBe(before + 2);
      await freeCooldown();
    });
    it("many refusals at once do not exhaust the connection pool", async () => {
      const j = await published(admin, other.userId);
      const r = await Promise.allSettled(Array.from({ length: 25 }, () => jobs.updateJob(manager, j.id, j.version, JOB)));
      expect(r.every((x) => x.status === "rejected" && x.reason.code === "NOT_FOUND")).toBe(true);
    }, 20_000);
  });
});
