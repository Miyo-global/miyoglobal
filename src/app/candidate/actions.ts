"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { RESUME_ERROR, resumeBytesOk } from "@/lib/resume";
import { addDocument, endSession, portalEnabled, requireCandidate, setCandidateCookie, startEmailSignIn, updateProfile, verifyEmailSignIn } from "@/server/candidates";
import { safeNext } from "@/server/google";
import { sameOrigin } from "@/server/request";

export type FormState = { error?: string; notice?: string } | null;
const FORBIDDEN: FormState = { error: "Forbidden" };
const GENERIC = "Something went wrong. Please try again in a moment.";
const str = (form: FormData, k: string) => (typeof form.get(k) === "string" ? (form.get(k) as string) : "");
const pick = (form: FormData, keys: string[]) => Object.fromEntries(keys.map((k) => [k, str(form, k)]));
const origin = async () => sameOrigin({ headers: await headers() });

export type EmailState = { error?: string; sentTo?: string } | null;

/** Sends one email with a sign-in link and a 6-digit code. New candidates get an account on first sign-in. */
export async function sendSignInEmail(_prev: EmailState, form: FormData): Promise<EmailState> {
  if (!portalEnabled() || !(await origin())) return { error: "Forbidden" };
  const p = z.email().max(200).safeParse(str(form, "email").trim().toLowerCase());
  if (!p.success) return { error: "Enter a valid email address." };
  const h = await headers();
  const linkBase = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}/api/candidate/email`;
  const next = safeNext(str(form, "next")) ?? undefined;
  const r = await startEmailSignIn(p.data, linkBase, next).catch(() => ({ ok: false as const, status: 500 as const, error: undefined }));
  if (!r.ok) {
    if (r.status === 503) return { error: "We couldn't send the email just now. Please use Continue with Google, or try again later." };
    return { error: r.error ?? GENERIC };
  }
  return { sentTo: p.data };
}

export async function verifySignInCode(_prev: FormState, form: FormData): Promise<FormState> {
  if (!portalEnabled() || !(await origin())) return FORBIDDEN;
  const p = z.object({ email: z.email().max(200), code: z.string().regex(/^\d{6}$/) }).safeParse(pick(form, ["email", "code"]));
  if (!p.success) return { error: "Enter the 6-digit code from the email." };
  const r = await verifyEmailSignIn(p.data).catch(() => ({ error: GENERIC }));
  if ("error" in r) return { error: r.error };
  await setCandidateCookie(r);
  const next = safeNext(str(form, "next"));
  redirect(r.isNew ? `/candidate/welcome${next ? `?next=${encodeURIComponent(next)}` : ""}` : (next ?? "/candidate"));
}

export async function signOut() {
  if (!(await origin())) return;
  await endSession();
  redirect("/candidate/login");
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

  const id = await requireCandidate();
  await updateProfile(id, {
    fullName: d.fullName,
    phone: d.phone || null,
    currentTitle: d.currentTitle || null,
    experienceYears: blank(d.experienceYears),
    noticePeriodDays: blank(d.noticePeriodDays),
    location: d.location || null,
    expectedCtc: d.expectedCtc || null,
    linkedinUrl: blank(d.linkedinUrl),
    qualification: d.qualification || null,
    university: d.university || null,
    graduationYear: blank(d.graduationYear),
    skills: d.skills.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 50),
  });

  if (upload && bytes) {
    // The design has one upload box labelled "Cover Letter / Certificates"; a CV is stored as the CV, other kinds are read from the file name.
    const kind = /cv|resume/i.test(upload.name) ? "cv" : /cover/i.test(upload.name) ? "cover_letter" : "certificate";
    await addDocument(id, { kind, fileName: upload.name, mimeType: upload.type || "application/octet-stream", bytes });
  }
  revalidatePath("/candidate", "layout");
  return { notice: "Profile changes saved successfully." };
}
