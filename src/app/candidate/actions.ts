"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { RESUME_ERROR, resumeBytesOk } from "@/lib/resume";
import { atsJson, clearCandidateSession, candidateSession, portal, setCandidateSession } from "@/server/ats";
import { sameOrigin } from "@/server/request";

export type FormState = { error?: string; notice?: string } | null;
type Session = { session: string; expiresAt: string };

const FORBIDDEN: FormState = { error: "Forbidden" };
const GENERIC = "Something went wrong. Please try again in a moment.";
const str = (form: FormData, k: string) => (typeof form.get(k) === "string" ? (form.get(k) as string) : "");
const pick = (form: FormData, keys: string[]) => Object.fromEntries(keys.map((k) => [k, str(form, k)]));
const origin = async () => sameOrigin({ headers: await headers() });

const email = z.email().max(160);
const password = z.string().min(8).max(200);

async function signInWith(r: { status: number; data: Session | null; error?: string }, fallback: string): Promise<FormState> {
  if (!r.data?.session) return { error: r.status && r.status < 500 && r.error ? r.error : fallback };
  await setCandidateSession(r.data.session, r.data.expiresAt);
  redirect("/candidate");
}

export async function signIn(_prev: FormState, form: FormData): Promise<FormState> {
  if (!(await origin())) return FORBIDDEN;
  const p = z.object({ email, password: z.string().min(1).max(200) }).safeParse(pick(form, ["email", "password"]));
  if (!p.success) return { error: "Enter your email and password." };
  const r = await atsJson<Session>("/api/site/portal/login", { method: "POST", body: { ...p.data, remember: form.get("remember") === "on" } });
  return signInWith(r, r.status === 401 ? "Incorrect email or password." : GENERIC);
}

export async function forgotPassword(_prev: FormState, form: FormData): Promise<FormState> {
  if (!(await origin())) return FORBIDDEN;
  const p = email.safeParse(str(form, "email"));
  if (!p.success) return { error: "Enter your email address above first." };
  const r = await atsJson("/api/site/portal/forgot", { method: "POST", body: { email: p.data } });
  return r.data ? { notice: "Password reset instructions will be sent to your registered email address." } : { error: GENERIC };
}

export async function register(_prev: FormState, form: FormData): Promise<FormState> {
  if (!(await origin())) return FORBIDDEN;
  const p = z
    .object({
      fullName: z.string().trim().min(1).max(120),
      email,
      phone: z.string().trim().min(5).max(40),
      country: z.enum(["India", "United Arab Emirates", "United States", "United Kingdom"]),
      password,
      confirm: z.string(),
      agree: z.literal("on"),
    })
    .safeParse(pick(form, ["fullName", "email", "phone", "country", "password", "confirm", "agree"]));
  if (!p.success) return { error: "Please complete every field, use a password of at least 8 characters, and accept the Terms." };
  if (p.data.password !== p.data.confirm) return { error: "The passwords do not match." };
  const { confirm: _c, agree: _a, ...body } = p.data;
  const r = await atsJson("/api/site/portal/register", { method: "POST", body });
  return r.data ? { notice: "Check your inbox for a link to verify your email address." } : { error: r.status === 429 && r.error ? r.error : GENERIC };
}

export async function verifyEmail(_prev: FormState, form: FormData): Promise<FormState> {
  if (!(await origin())) return FORBIDDEN;
  const token = str(form, "token").slice(0, 500);
  if (!token) return { error: "This verification link is invalid or has expired." };
  return signInWith(await atsJson<Session>("/api/site/portal/verify", { method: "POST", body: { token } }), "This verification link is invalid or has expired.");
}

export async function resetPassword(_prev: FormState, form: FormData): Promise<FormState> {
  if (!(await origin())) return FORBIDDEN;
  const p = z.object({ token: z.string().min(1).max(500), password, confirm: z.string() }).safeParse(pick(form, ["token", "password", "confirm"]));
  if (!p.success) return { error: "Use a password of at least 8 characters." };
  if (p.data.password !== p.data.confirm) return { error: "The passwords do not match." };
  const r = await atsJson<Session>("/api/site/portal/reset", { method: "POST", body: { token: p.data.token, password: p.data.password } });
  return signInWith(r, "This reset link is invalid or has expired.");
}

export async function signOut() {
  if (!(await origin())) return;
  const session = await candidateSession();
  if (session) await atsJson("/api/site/portal/logout", { method: "POST", session });
  await clearCandidateSession();
  redirect("/candidate/login");
}

const appId = z.string().regex(/^[\w-]{1,80}$/);

export async function respondToOffer(form: FormData) {
  if (!(await origin())) return;
  const p = z.object({ id: appId, decision: z.enum(["accept", "decline"]) }).safeParse(pick(form, ["id", "decision"]));
  if (!p.success) return;
  await portal(`/api/site/portal/applications/${p.data.id}/offer`, { method: "POST", body: { decision: p.data.decision } });
  revalidatePath(`/candidate/applications/${p.data.id}`);
}

export async function withdrawApplication(form: FormData) {
  if (!(await origin())) return;
  const p = appId.safeParse(str(form, "id"));
  if (!p.success) return;
  await portal(`/api/site/portal/applications/${p.data}/withdraw`, { method: "POST" });
  revalidatePath(`/candidate/applications/${p.data}`);
}

const optText = (max: number) => z.string().trim().max(max);
const optInt = (min: number, max: number) => z.union([z.literal(""), z.coerce.number().int().min(min).max(max)]);

export async function saveProfile(_prev: FormState, form: FormData): Promise<FormState> {
  if (!(await origin())) return FORBIDDEN;
  const p = z
    .object({
      fullName: z.string().trim().min(1).max(120),
      phone: optText(40),
      currentTitle: optText(120),
      experienceYears: z.union([z.literal(""), z.coerce.number().min(0).max(60)]),
      noticePeriodDays: optInt(0, 180),
      location: optText(120),
      expectedCtc: optText(60),
      linkedinUrl: z.union([z.literal(""), z.url({ protocol: /^https$/ }).max(300)]),
      qualification: optText(120),
      university: optText(160),
      graduationYear: optInt(1950, 2100),
      skills: optText(1000),
    })
    .safeParse(pick(form, ["fullName", "phone", "currentTitle", "experienceYears", "noticePeriodDays", "location", "expectedCtc", "linkedinUrl", "qualification", "university", "graduationYear", "skills"]));
  if (!p.success) return { error: "Please check the highlighted details: numbers must be numbers and the LinkedIn URL must start with https://." };
  const d = p.data;
  const blank = <T,>(v: T | "") => (v === "" ? null : v);

  const file = form.get("document");
  const upload = file instanceof File && file.size > 0 ? file : null;
  let bytes: Uint8Array | null = null;
  if (upload) {
    bytes = new Uint8Array(await upload.arrayBuffer());
    if (!resumeBytesOk(bytes, upload.name)) return { error: RESUME_ERROR };
  }

  const r = await portal("/api/site/portal/profile", {
    method: "PATCH",
    body: {
      ...d,
      phone: blank(d.phone),
      experienceYears: blank(d.experienceYears),
      noticePeriodDays: blank(d.noticePeriodDays),
      graduationYear: blank(d.graduationYear),
      linkedinUrl: blank(d.linkedinUrl),
      skills: d.skills.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 50),
    },
  });
  if (!r.data) return { error: r.status && r.status < 500 && r.error ? r.error : GENERIC };

  if (upload && bytes) {
    // ponytail: the design has one upload box labelled "Cover Letter / Certificates"; the kind is read from the file name. Add a kind picker if the design gets one.
    const kind = /cover/i.test(upload.name) ? "cover_letter" : "certificate";
    const doc = await portal("/api/site/portal/documents", {
      method: "POST",
      body: { kind, fileName: upload.name.slice(0, 120), mimeType: upload.type || "application/octet-stream", base64: Buffer.from(bytes).toString("base64") },
    });
    if (!doc.data) return { error: doc.status && doc.status < 500 && doc.error ? doc.error : "Your profile was saved, but the document could not be uploaded." };
  }
  revalidatePath("/candidate", "layout");
  return { notice: "Profile changes saved successfully." };
}
