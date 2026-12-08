"use client";

import Link from "next/link";
import { startTransition, useActionState, useRef, useState } from "react";
import { forgotPassword, register, signIn, type FormState } from "@/app/candidate/actions";
import { BTN_SUBMIT, INPUT, LABEL, Notice } from "./ui";

const TAB_ON = "py-2 rounded-sm bg-surface text-on-surface font-label text-label-md";
const TAB_OFF = "py-2 rounded-sm text-on-surface-variant font-label text-label-md hover:text-on-surface";
const COUNTRIES = ["India", "United Arab Emirates", "United States", "United Kingdom"];

// Submit without the form action prop so a failed attempt keeps what was typed.
const submit = (dispatch: (f: FormData) => void) => (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const data = new FormData(e.currentTarget);
  startTransition(() => dispatch(data));
};

/** Sign In / Create Account tabs with forgot password (Stitch candidate_login_registration). */
export function LoginPanel({ google = false, googleFailed = false }: { google?: boolean; googleFailed?: boolean }) {
  const [tab, setTab] = useState<"login" | "register">("login");
  const [loginState, login, loggingIn] = useActionState<FormState, FormData>(signIn, null);
  const [forgotState, forgot] = useActionState<FormState, FormData>(forgotPassword, null);
  const [regState, reg, registering] = useActionState<FormState, FormData>(register, null);
  const [last, setLast] = useState<"login" | "forgot">("login");
  const loginForm = useRef<HTMLFormElement>(null);

  return (
    <>
      <div className="grid grid-cols-2 gap-2 p-1 rounded-DEFAULT bg-surface-container" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "login"} onClick={() => setTab("login")} className={tab === "login" ? TAB_ON : TAB_OFF}>
          Sign In
        </button>
        <button type="button" role="tab" aria-selected={tab === "register"} onClick={() => setTab("register")} className={tab === "register" ? TAB_ON : TAB_OFF}>
          Create Account
        </button>
      </div>

      <form ref={loginForm} hidden={tab !== "login"} onSubmit={(e) => (setLast("login"), submit(login)(e))} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>Email</span>
          <input name="email" type="email" required autoComplete="email" maxLength={160} className={INPUT} />
        </label>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className={LABEL}>
              Password
            </label>
            <button
              type="button"
              onClick={() => {
                setLast("forgot");
                const data = new FormData(loginForm.current!);
                startTransition(() => forgot(data));
              }}
              className="font-label text-label-sm text-on-surface-variant hover:text-on-surface underline"
            >
              Forgot password?
            </button>
          </div>
          <input id="login-password" name="password" type="password" required autoComplete="current-password" maxLength={200} className={INPUT} />
        </div>
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input name="remember" type="checkbox" defaultChecked className="rounded-sm border-outline-variant text-primary focus:ring-primary" />
          <span className="font-body text-body-sm text-on-surface-variant">Remember me on this device</span>
        </label>
        <button type="submit" disabled={loggingIn} className={BTN_SUBMIT}>
          Sign in to Candidate Portal
        </button>
      </form>

      <form hidden={tab !== "register"} onSubmit={submit(reg)} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>Full name</span>
          <input name="fullName" type="text" required maxLength={120} autoComplete="name" placeholder="Your full name" className={INPUT} />
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className={LABEL}>Email</span>
            <input name="email" type="email" required maxLength={160} autoComplete="email" placeholder="you@email.com" className={INPUT} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL}>Mobile number</span>
            <input name="phone" type="tel" required maxLength={40} autoComplete="tel" placeholder="+91 98765 43210" className={INPUT} />
          </label>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>Country</span>
          <select name="country" className={INPUT}>
            {COUNTRIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className={LABEL}>Password</span>
            <input name="password" type="password" required minLength={8} maxLength={200} autoComplete="new-password" placeholder="Min 8 characters" className={INPUT} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL}>Confirm password</span>
            <input name="confirm" type="password" required minLength={8} maxLength={200} autoComplete="new-password" placeholder="Re-enter password" className={INPUT} />
          </label>
        </div>
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input name="agree" type="checkbox" required className="rounded-sm border-outline-variant text-primary focus:ring-primary" />
          <span className="font-body text-body-sm text-on-surface-variant">
            I agree to the{" "}
            <Link href="/terms" className="underline text-on-surface">
              Terms
            </Link>{" "}
            &amp;{" "}
            <Link href="/privacy-policy" className="underline text-on-surface">
              Privacy Policy
            </Link>
            .
          </span>
        </label>
        <button type="submit" disabled={registering} className={BTN_SUBMIT}>
          Create Account &amp; Verify Email
        </button>
      </form>

      {google && (
        <a href="/api/candidate/google" className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-DEFAULT border border-outline-variant bg-surface text-on-surface font-label text-label-lg hover:bg-surface-container">
          Continue with Google
        </a>
      )}

      <Notice state={googleFailed && !loginState && !regState && !forgotState ? { error: "Google sign-in didn't work. Please try again or use your email and password." } : tab === "register" ? regState : last === "forgot" ? forgotState : loginState} />
    </>
  );
}
