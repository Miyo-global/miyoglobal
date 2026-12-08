"use client";

import { useActionState } from "react";
import { resetPassword, verifyEmail, type FormState } from "@/app/candidate/actions";
import { BTN_SUBMIT, INPUT, LABEL, Notice } from "./ui";

/** The verify-email and reset-password forms behind the emailed links. A click is needed, so link scanners cannot spend the token. */
export function TokenForm({ kind, token }: { kind: "verify" | "reset"; token: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(kind === "verify" ? verifyEmail : resetPassword, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      {kind === "reset" && (
        <>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL}>New password</span>
            <input name="password" type="password" required minLength={8} maxLength={200} autoComplete="new-password" placeholder="Min 8 characters" className={INPUT} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL}>Confirm password</span>
            <input name="confirm" type="password" required minLength={8} maxLength={200} autoComplete="new-password" placeholder="Re-enter password" className={INPUT} />
          </label>
        </>
      )}
      <button type="submit" disabled={pending} className={BTN_SUBMIT}>
        {kind === "verify" ? "Verify email & sign in" : "Reset password & sign in"}
      </button>
      <Notice state={state} />
    </form>
  );
}
