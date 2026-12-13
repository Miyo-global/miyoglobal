"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  type FieldErrors,
  PROFILE_INPUTS,
  validateProfile,
} from "@/lib/profile-schema";
import { resumeBytesOk } from "@/lib/resume";
import {
  addDocument,
  endSession,
  portalEnabled,
  requireCandidate,
  setCandidateCookie,
  signedInProfile,
  startEmailSignIn,
  updateProfile,
  verifyEmailSignIn,
} from "@/server/candidates";
import { safeNext } from "@/server/google";
import { sameOrigin } from "@/server/request";

export type FormState = { error?: string; notice?: string } | null;
const FORBIDDEN: FormState = { error: "Forbidden" };
const GENERIC = "Something went wrong. Please try again in a moment.";
const str = (form: FormData, k: string) =>
  typeof form.get(k) === "string" ? (form.get(k) as string) : "";
const pick = (form: FormData, keys: string[]) =>
  Object.fromEntries(keys.map((k) => [k, str(form, k)]));
const origin = async () => sameOrigin({ headers: await headers() });

export type EmailState = { error?: string; sentTo?: string } | null;

/** Sends one email with a sign-in link and a 6-digit code. New candidates get an account on first sign-in. */
export async function sendSignInEmail(
  _prev: EmailState,
  form: FormData,
): Promise<EmailState> {
  if (!portalEnabled() || !(await origin())) return { error: "Forbidden" };
  const p = z
    .email()
    .max(200)
    .safeParse(str(form, "email").trim().toLowerCase());
  if (!p.success) return { error: "Enter a valid email address." };
  const h = await headers();
  const linkBase = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}/api/candidate/email`;
  const next = safeNext(str(form, "next")) ?? undefined;
  const r = await startEmailSignIn(p.data, linkBase, next).catch(() => ({
    ok: false as const,
    status: 500 as const,
    error: undefined,
  }));
  if (!r.ok) {
    if (r.status === 503)
      return {
        error:
          "We couldn't send the email just now. Please use Continue with Google, or try again later.",
      };
    return { error: r.error ?? GENERIC };
  }
  return { sentTo: p.data };
}

export async function verifySignInCode(
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  if (!portalEnabled() || !(await origin())) return FORBIDDEN;
  const p = z
    .object({ email: z.email().max(200), code: z.string().regex(/^\d{6}$/) })
    .safeParse(pick(form, ["email", "code"]));
  if (!p.success) return { error: "Enter the 6-digit code from the email." };
  const r = await verifyEmailSignIn(p.data).catch(() => ({ error: GENERIC }));
  if ("error" in r) return { error: r.error };
  await setCandidateCookie(r);
  const next = safeNext(str(form, "next"));
  redirect(
    r.isNew
      ? `/candidate/welcome${next ? `?next=${encodeURIComponent(next)}` : ""}`
      : (next ?? "/candidate"),
  );
}

export async function signOut() {
  if (!(await origin())) return;
  await endSession();
  redirect("/candidate/login");
}

export type ProfileFormState = {
  error?: string;
  notice?: string;
  fieldErrors?: FieldErrors;
} | null;

export async function saveProfile(
  _prev: ProfileFormState,
  form: FormData,
): Promise<ProfileFormState> {
  if (!(await origin())) return FORBIDDEN;
  const id = await requireCandidate();
  const current = await signedInProfile();
  const v = validateProfile(pick(form, [...PROFILE_INPUTS]), {
    needConsent: !current?.consentAt,
  });
  const file = form.get("document");
  const upload = file instanceof File && file.size > 0 ? file : null;
  const fieldErrors: FieldErrors = v.ok ? {} : { ...v.errors };
  let bytes: Uint8Array | null = null;
  if (upload) {
    bytes = new Uint8Array(await upload.arrayBuffer());
    if (!resumeBytesOk(bytes, upload.name))
      fieldErrors.document = "Upload a PDF or DOCX file under 3 MB.";
  }
  if (!v.ok || fieldErrors.document) {
    const n = Object.keys(fieldErrors).length;
    return {
      error: `Please fix ${n === 1 ? "the highlighted field" : `the ${n} highlighted fields`} and save again.`,
      fieldErrors,
    };
  }

  await updateProfile(id, {
    ...v.data,
    ...(current?.consentAt ? {} : { consentAt: new Date() }),
  });

  if (upload && bytes) {
    const picked = str(form, "documentKind");
    const kind =
      picked === "cv" || picked === "cover_letter" || picked === "certificate"
        ? picked
        : "cv";
    await addDocument(id, {
      kind,
      fileName: upload.name,
      mimeType: upload.type || "application/octet-stream",
      bytes,
    });
  }
  revalidatePath("/candidate", "layout");
  return { notice: "Profile changes saved successfully." };
}
