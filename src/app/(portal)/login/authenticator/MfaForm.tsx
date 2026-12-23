"use client";

import { useState, useTransition } from "react";
import { ActionForm } from "@/components/portal/forms";
import { BTN, Field, Notice } from "@/components/portal/ui";
import { startMfaAction, verifyMfaAction } from "../../actions";

type Setup = { key: string; uri: string; recoveryCodes: string[] };

export function MfaForm({ enrolled }: { enrolled: boolean }) {
  const [setup, setSetup] = useState<Setup | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();

  if (!enrolled && !setup)
    return (
      <div className="flex flex-col gap-4">
        <p className="font-body text-body-md text-on-surface-variant">MIYO Desk needs a second step at every sign-in. Have Google Authenticator, 1Password, Authy or a similar app ready.</p>
        {error && <Notice tone="err">{error}</Notice>}
        <button
          type="button"
          className={`${BTN.primary} self-start`}
          disabled={busy}
          onClick={() =>
            start(async () => {
              const r = await startMfaAction();
              if ("error" in r) setError(r.error);
              else setSetup(r);
            })
          }
        >
          {busy ? "Preparing…" : "Show my setup key"}
        </button>
      </div>
    );

  return (
    <div className="flex flex-col gap-6">
      {setup && (
        <>
          <div className="flex flex-col gap-2">
            <h2 className="font-headline text-title-lg">1. Add the key to your app</h2>
            <p className="font-body text-body-md text-on-surface-variant">Choose “enter a setup key” in the app and type this, or open it directly on this device.</p>
            <code data-testid="mfa-key" className="break-all rounded-DEFAULT border border-outline-variant bg-surface-container-low p-3 text-body-md">{setup.key}</code>
            <a href={setup.uri} className={`${BTN.secondary} self-start`}>Open in an authenticator app</a>
          </div>
          <div className="flex flex-col gap-2">
            <h2 className="font-headline text-title-lg">2. Save your recovery codes</h2>
            <p className="font-body text-body-md text-on-surface-variant">Each works once if you lose your phone. We cannot show them again.</p>
            <ul className="grid grid-cols-2 gap-2 rounded-DEFAULT border border-outline-variant bg-surface-container-low p-3 font-mono text-body-sm">
              {setup.recoveryCodes.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            <label className="flex min-h-11 items-center gap-3 font-body text-body-md">
              <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} className="size-5 rounded-sm border-outline text-primary" />
              I have saved these codes somewhere safe
            </label>
          </div>
          {saved && <h2 className="font-headline text-title-lg">3. Confirm it works</h2>}
        </>
      )}
      {(enrolled || saved) && (
        <ActionForm action={verifyMfaAction} submit="Continue" busy="Checking…">
          <Field label={enrolled ? "Code from your app, or a recovery code" : "6-digit code from your app"} name="code" required autoComplete="one-time-code" maxLength={30} />
        </ActionForm>
      )}
    </div>
  );
}
