"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function CmsLoginForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState<"" | "code" | "link">("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const fail = (status?: number) => setError(status === 429 ? "Too many attempts. Wait a minute and try again." : "Something went wrong. Try again.");

  async function sendCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error: err } = await authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" });
    setBusy(false);
    if (err) return fail(err.status);
    setSent("code");
  }

  async function sendLink() {
    if (!email) return setError("Enter your email first.");
    setBusy(true);
    setError("");
    const { error: err } = await authClient.signIn.magicLink({ email, callbackURL: "/", errorCallbackURL: "/login?error=link" });
    setBusy(false);
    if (err) return fail(err.status);
    setSent("link");
  }

  async function verify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const otp = String(new FormData(e.currentTarget).get("otp")).trim();
    const { error: err } = await authClient.signIn.emailOtp({ email, otp });
    if (err) {
      setBusy(false);
      return setError(err.status === 429 ? "Too many attempts. Wait a minute and try again." : "That code is wrong or has expired.");
    }
    window.location.replace("/");
  }

  const describedBy = error ? "login-error" : undefined;
  const errorLine = error && <p className="error" role="alert" id="login-error">{error}</p>;

  if (sent === "link")
    return (
      <>
        <p role="status">If {email} has CMS access, a sign-in link is on its way. Open it on this device.</p>
        <button type="button" className="btn secondary block" onClick={() => setSent("")}>Use a different email</button>
      </>
    );

  if (sent === "code")
    return (
      <form onSubmit={verify}>
        <p role="status">If {email} has CMS access, a 6-digit code is on its way.</p>
        <div className="field">
          <label htmlFor="login-otp">Code</label>
          <input id="login-otp" name="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required autoFocus aria-describedby={describedBy} />
        </div>
        {errorLine}
        <button className="btn primary block" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        <button type="button" className="btn secondary block" onClick={() => { setSent(""); setError(""); }}>Use a different email</button>
      </form>
    );

  return (
    <form onSubmit={sendCode}>
      <div className="field">
        <label htmlFor="login-email">Email</label>
        <input id="login-email" name="email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value.trim())} aria-describedby={describedBy} />
      </div>
      {errorLine}
      <button className="btn primary block" disabled={busy}>{busy ? "Sending…" : "Email me a code"}</button>
      <p className="muted auth-or">or</p>
      <button type="button" className="btn secondary block" disabled={busy} onClick={sendLink}>Email me a sign-in link</button>
    </form>
  );
}
