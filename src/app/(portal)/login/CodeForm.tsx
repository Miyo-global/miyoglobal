"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { BTN, INPUT, LINK, Notice } from "@/components/portal/ui";
import { sendCodeAction, verifyCodeAction } from "../actions";

const RESEND = 45;

export function CodeForm({ kind, label, help, next, email: initial }: { kind: string; label: string; help: string; next: string; email: string }) {
  const [email, setEmail] = useState(initial);
  const [step, setStep] = useState<"email" | "code">("email");
  const [wait, setWait] = useState(0);
  const [sent, send, sending] = useActionState(async (prev: Awaited<ReturnType<typeof sendCodeAction>>, f: FormData) => {
    const r = await sendCodeAction(prev, f);
    if (r?.ok) {
      setStep("code");
      setWait(RESEND);
    }
    return r;
  }, null);
  const [verified, verify, verifying] = useActionState(verifyCodeAction, null);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (step === "code") codeRef.current?.focus();
  }, [step]);
  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => setWait((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const data = (extra: Record<string, string> = {}) => {
    const f = new FormData();
    for (const [k, v] of Object.entries({ kind, email, next, ...extra })) f.set(k, v);
    return f;
  };
  const error = step === "email" ? sent && !sent.ok && sent.message : (verified && !verified.ok && verified.at > (sent?.at ?? 0) && verified.message) || (sent && !sent.ok && sent.message);

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        const code = codeRef.current?.value ?? "";
        startTransition(() => (step === "email" ? send(data()) : verify(data({ code }))));
      }}
    >
      <div aria-live="polite" className="empty:hidden">
        {error ? <Notice tone="err">{error}</Notice> : step === "code" ? <Notice>If {email} can sign in here, a 6-digit code is on its way. It works for 10 minutes.</Notice> : null}
      </div>
      {step === "email" ? (
        <label className="flex flex-col gap-1.5 font-label text-label-md text-on-surface">
          {label}
          <input type="email" name="email" autoComplete="email" required maxLength={160} value={email} onChange={(e) => setEmail(e.target.value)} className={INPUT} />
        </label>
      ) : (
        <label className="flex flex-col gap-1.5 font-label text-label-md text-on-surface">
          6-digit code
          <input ref={codeRef} name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" required maxLength={7} className={`${INPUT} text-title-lg tabular-nums`} />
        </label>
      )}
      <button className={`${BTN.primary} w-full`} disabled={sending || verifying}>
        {step === "email" ? (sending ? "Sending…" : "Email me a code") : verifying ? "Checking…" : "Sign in"}
      </button>
      {step === "code" ? (
        <div className="flex flex-wrap justify-between gap-3">
          <button type="button" className={`${LINK} min-h-11 disabled:opacity-60 disabled:no-underline`} disabled={wait > 0 || sending} onClick={() => startTransition(() => send(data()))}>
            {wait > 0 ? `Send a new code in ${wait} s` : "Send a new code"}
          </button>
          <button type="button" className={`${LINK} min-h-11`} onClick={() => setStep("email")}>
            Use another address
          </button>
        </div>
      ) : (
        <p className="font-body text-body-sm text-on-surface-variant">{help}</p>
      )}
    </form>
  );
}
