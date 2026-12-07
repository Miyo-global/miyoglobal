import type { ReactNode } from "react";

type Base = { name: string; label: string; hint?: string; required?: boolean; id?: string; full?: boolean };

const Label = ({ id, label, required, hint }: { id: string; label: string; required?: boolean; hint?: string }) => (
  <>
    <label htmlFor={id} className="field-label">
      {label}
      {required ? <span className="field-req"> (required)</span> : <span className="field-opt"> (optional)</span>}
    </label>
    {hint && (
      <p id={`${id}-hint`} className="field-hint small muted">
        {hint}
      </p>
    )}
  </>
);

/** Labelled input; label sits above the field. SmartForm adds aria-invalid and the error text. */
export function FormField({ name, label, hint, required, id = name, full, type = "text", autoComplete, placeholder, maxLength, defaultValue }: Base & { type?: string; autoComplete?: string; placeholder?: string; maxLength?: number; defaultValue?: string }) {
  return (
    <div className={`field${full ? " field-full" : ""}`}>
      <Label id={id} label={label} required={required} hint={hint} />
      <input id={id} name={name} type={type} required={required} autoComplete={autoComplete} placeholder={placeholder} maxLength={maxLength} defaultValue={defaultValue} aria-describedby={hint ? `${id}-hint ${id}-err` : `${id}-err`} />
      <p id={`${id}-err`} className="field-error" />
    </div>
  );
}

export function TextArea({ name, label, hint, required, id = name, full = true, rows = 5, placeholder, maxLength = 4000 }: Base & { rows?: number; placeholder?: string; maxLength?: number }) {
  return (
    <div className={`field${full ? " field-full" : ""}`}>
      <Label id={id} label={label} required={required} hint={hint} />
      <textarea id={id} name={name} rows={rows} required={required} placeholder={placeholder} maxLength={maxLength} aria-describedby={hint ? `${id}-hint ${id}-err` : `${id}-err`} />
      <p id={`${id}-err`} className="field-error" />
    </div>
  );
}

export function Select({ name, label, hint, required, id = name, full, options, defaultValue = "" }: Base & { options: { value: string; label: string }[]; defaultValue?: string }) {
  return (
    <div className={`field${full ? " field-full" : ""}`}>
      <Label id={id} label={label} required={required} hint={hint} />
      <select id={id} name={name} required={required} defaultValue={defaultValue} aria-describedby={hint ? `${id}-hint ${id}-err` : `${id}-err`}>
        <option value="">Select…</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <p id={`${id}-err`} className="field-error" />
    </div>
  );
}

export function Consent({ children, id = "consent" }: { children: ReactNode; id?: string }) {
  return (
    <div className="field field-full field-check">
      <input id={id} name="consent" type="checkbox" value="yes" required aria-describedby={`${id}-err`} />
      <label htmlFor={id}>{children}</label>
      <p id={`${id}-err`} className="field-error" />
    </div>
  );
}

/** Off-screen honeypot; bots fill it, people never see it. */
export const Honeypot = () => (
  <div className="hp" aria-hidden="true">
    <label htmlFor="website">Leave this empty</label>
    <input id="website" type="text" name="website" tabIndex={-1} autoComplete="off" />
  </div>
);
