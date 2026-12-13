"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { Role } from "@/components/referrals/types";
import { Icon } from "@/components/ui/Icon";
import { CONTACT_EMAIL } from "@/content/site";
import { EVENTS, track } from "@/lib/analytics";

const MAX_CV_MB = 3;
const input =
  "w-full px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline-variant text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary aria-[invalid=true]:border-error";
const labelCls = "font-label text-label-md text-on-surface";
const okEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

type Banner = { tone: "info" | "ok" | "err"; text: string } | null;

type Props = {
  selected: Role | null;
  hasRoles: boolean;
  onClearSelection: () => void;
  onChooseRole: () => void;
};

/** Candidate application. With a role selected it applies for that role; without one it sends the CV for future roles. */
export function ApplyForm({ selected, hasRoles, onClearSelection, onChooseRole }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [banner, setBanner] = useState<Banner>(null);
  const [invalid, setInvalid] = useState("");

  const show = (b: Banner) => {
    setBanner(b);
    requestAnimationFrame(() => bannerRef.current?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    const f = e.currentTarget;
    const data = new FormData(f);
    const val = (n: string) => String(data.get(n) ?? "").trim();
    const file = (f.elements.namedItem("cv") as HTMLInputElement).files?.[0];
    const fail = (name: string, text: string) => {
      setInvalid(name);
      show({ tone: "err", text });
      (f.elements.namedItem(name) as HTMLElement | null)?.focus();
    };
    if (!val("name")) return fail("name", "Please enter your full name.");
    if (!okEmail(val("email"))) return fail("email", "Please enter a valid email address.");
    if (!file) return fail("cv", "Please attach your CV.");
    if (!/\.(pdf|docx)$/i.test(file.name)) return fail("cv", "Your CV must be a PDF or DOCX file.");
    if (file.size > MAX_CV_MB * 1024 * 1024) return fail("cv", `Your CV must be smaller than ${MAX_CV_MB}MB.`);
    if (!(f.elements.namedItem("consent") as HTMLInputElement).checked) return fail("consent", "Please agree to how we use your details.");
    setInvalid("");

    data.set("kind", selected ? "apply" : "register");
    data.set("job", selected ? selected.ref : "");
    data.set("consent", "yes");
    setSubmitting(true);
    show({ tone: "info", text: "Sending your application, please wait…" });
    try {
      const r = await fetch("/api/candidate", { method: "POST", body: data });
      const d = (await r.json().catch(() => null)) as { ok?: boolean; error?: string; mode?: string } | null;
      if (!r.ok || !d?.ok) throw new Error(d?.error || `The server returned status ${r.status}.`);
      track(EVENTS.jobApplySubmit, { kind: selected ? "apply" : "register" });
      const what = selected ? `Your application for ${selected.title}` : "Your CV";
      f.reset();
      onClearSelection();
      show({
        tone: "ok",
        text:
          d.mode === "dry-run"
            ? `${what} passed every check. This is a test site, so nothing was saved or sent.`
            : d.mode === "portal"
              ? `${what} is saved to your candidate account. You can see it on your dashboard.`
              : `${what} has reached our recruitment team. If your profile fits, a recruiter will contact you by email.`,
      });
    } catch (err) {
      show({ tone: "err", text: `${err instanceof Error ? err.message : "Something went wrong."} You can also email your CV to ${CONTACT_EMAIL}.` });
    } finally {
      setSubmitting(false);
    }
  };

  const inv = (n: string) => (invalid === n ? true : undefined);
  const tone = banner?.tone;

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px opacity-0" />

      <div className="flex flex-col gap-1.5">
        <p id="role-label" className={labelCls}>
          Role
        </p>
        <div
          role="group"
          aria-labelledby="role-label"
          className={`flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-DEFAULT bg-surface border ${selected ? "border-primary" : "border-outline-variant"}`}
        >
          {selected ? (
            <p className="font-body text-body-sm text-on-surface">
              <span className="font-semibold">{selected.title}</span>
              <span className="text-on-surface-variant">
                {" "}
                · {selected.location} · ID {selected.ref}
              </span>
            </p>
          ) : (
            <p className="font-body text-body-sm text-on-surface-variant">No role selected. We will keep your CV on file for suitable future roles.</p>
          )}
          <div className="flex gap-4">
            {selected && (
              <button type="button" onClick={onClearSelection} className="font-label text-label-md text-on-surface-variant underline underline-offset-4 hover:no-underline py-1">
                Clear
              </button>
            )}
            {hasRoles && (
              <button type="button" onClick={onChooseRole} className="font-label text-label-md text-primary underline underline-offset-4 hover:no-underline py-1">
                {selected ? "Change role" : "Choose a role"}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="apply-name" className={labelCls}>
            Full name
          </label>
          <input id="apply-name" name="name" type="text" autoComplete="name" maxLength={120} aria-invalid={inv("name")} className={input} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="apply-email" className={labelCls}>
            Email
          </label>
          <input id="apply-email" name="email" type="email" autoComplete="email" maxLength={160} aria-invalid={inv("email")} className={input} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="apply-phone" className={labelCls}>
            Phone <span className="text-on-surface-variant font-body text-body-sm">(optional)</span>
          </label>
          <input id="apply-phone" name="phone" type="tel" autoComplete="tel" maxLength={40} className={input} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="apply-location" className={labelCls}>
            Current city <span className="text-on-surface-variant font-body text-body-sm">(optional)</span>
          </label>
          <input id="apply-location" name="location" type="text" autoComplete="address-level2" maxLength={120} className={input} />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="apply-note" className={labelCls}>
          Anything we should know? <span className="text-on-surface-variant font-body text-body-sm">(optional)</span>
        </label>
        <textarea id="apply-note" name="note" rows={4} maxLength={2000} placeholder="Notice period, current role, preferred locations…" className={input} />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="apply-cv" className={labelCls}>
          CV (PDF or DOCX, max {MAX_CV_MB}MB)
        </label>
        <input
          id="apply-cv"
          name="cv"
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          aria-invalid={inv("cv")}
          className="block w-full text-body-sm text-on-surface-variant file:mr-4 file:py-2 file:px-4 file:rounded-DEFAULT file:border file:border-solid file:border-outline-variant file:bg-surface file:text-on-surface file:font-label file:text-label-md hover:file:bg-surface-container file:cursor-pointer"
        />
      </div>

      <label className="flex items-start gap-3 cursor-pointer min-h-11">
        <input id="apply-consent" name="consent" type="checkbox" value="yes" aria-invalid={inv("consent")} className="mt-0.5 size-5 shrink-0 rounded-sm border-outline text-primary focus:ring-primary" />
        <span className="font-body text-body-sm text-on-surface">
          I agree that MIYO Global may use my details and CV to consider me for this and similar roles, as described in the{" "}
          <Link href="/privacy-policy" className="font-semibold text-primary underline underline-offset-4 hover:no-underline">
            Privacy Policy
          </Link>
          .
        </span>
      </label>

      <div
        ref={bannerRef}
        role="status"
        aria-live="polite"
        className={
          banner
            ? `flex items-start gap-3 p-4 rounded-DEFAULT border font-body text-body-sm ${
                tone === "ok" ? "bg-success-container border-success text-on-success-container" : tone === "err" ? "bg-error-container border-error text-on-error-container" : "bg-surface border-outline-variant text-on-surface"
              }`
            : "sr-only"
        }
      >
        {banner && (
          <>
            <Icon name={tone === "ok" ? "check_circle" : tone === "err" ? "error" : "info"} className="size-5 shrink-0" />
            <span>{banner.text}</span>
          </>
        )}
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={submitting} className="px-6 py-3 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed">
          {submitting ? "Sending…" : selected ? "Submit application" : "Send my CV"}
        </button>
      </div>
    </form>
  );
}
