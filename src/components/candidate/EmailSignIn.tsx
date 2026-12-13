"use client";

import { useActionState } from "react";
import {
  sendSignInEmail,
  verifySignInCode,
  type EmailState,
  type FormState,
} from "@/app/candidate/actions";
import { BTN_SUBMIT, INPUT, LABEL, Notice } from "./ui";

/** Email sign-in: one email carries both a link and a 6-digit code; either signs the candidate in. */
export function EmailSignIn({ next }: { next?: string | null }) {
  const [sent, send, sending] = useActionState<EmailState, FormData>(
    sendSignInEmail,
    null,
  );
  const [checked, check, checking] = useActionState<FormState, FormData>(
    verifySignInCode,
    null,
  );

  if (sent?.sentTo) {
    return (
      <form action={check} className="flex flex-col gap-4">
        <Notice
          state={{
            notice: `We sent a sign-in link and a 6-digit code to ${sent.sentTo}. Click the link, or enter the code here.`,
          }}
        />
        <input type="hidden" name="email" value={sent.sentTo} />
        {next && <input type="hidden" name="next" value={next} />}
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>6-digit code</span>
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            required
            className={`${INPUT} tracking-[0.4em]`}
          />
        </label>
        <button type="submit" disabled={checking} className={BTN_SUBMIT}>
          {checking ? "Signing in…" : "Sign in"}
        </button>
        <Notice state={checked} />
      </form>
    );
  }

  return (
    <form action={send} className="flex flex-col gap-4">
      {next && <input type="hidden" name="next" value={next} />}
      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>Email</span>
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          maxLength={200}
          placeholder="you@email.com"
          className={INPUT}
        />
      </label>
      <button type="submit" disabled={sending} className={BTN_SUBMIT}>
        {sending ? "Sending…" : "Email me a sign-in link and code"}
      </button>
      <Notice state={sent} />
    </form>
  );
}
