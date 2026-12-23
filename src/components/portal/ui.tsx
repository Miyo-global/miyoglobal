import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";

export const INPUT = "w-full rounded-DEFAULT bg-surface border border-outline-variant px-3.5 py-2.5 font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary disabled:bg-surface-container disabled:text-on-surface-variant read-only:bg-surface-container-low";
const btn = "inline-flex min-h-11 items-center justify-center gap-2 px-5 rounded-DEFAULT font-label text-label-lg transition-colors duration-state-change disabled:opacity-50 disabled:cursor-not-allowed";
export const BTN = { primary: `${btn} bg-primary text-on-primary hover:opacity-90`, secondary: `${btn} bg-surface text-on-surface border border-outline-variant hover:bg-surface-container`, danger: `${btn} bg-surface text-error border border-error hover:bg-error-container` } as const;
export const LINK = "font-label text-label-md text-primary underline underline-offset-4 hover:no-underline";

export function PageHead({ title, lead, back, children }: { title: string; lead?: ReactNode; back?: { href: string; label: string }; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 pb-6">
      <div className="min-w-0 flex flex-col gap-1.5">
        {back && (
          <Link href={back.href} className="inline-flex min-h-11 items-center gap-1 self-start font-label text-label-md text-on-surface-variant hover:text-on-surface">
            <Icon name="chevron_left" className="size-5" />
            {back.label}
          </Link>
        )}
        <h1 className="font-headline text-headline-md-mobile lg:text-headline-md text-on-surface break-words">{title}</h1>
        {lead && <div className="font-body text-body-md text-on-surface-variant max-w-prose">{lead}</div>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </header>
  );
}

export function Section({ title, children, aside, id }: { title: string; children: ReactNode; aside?: ReactNode; id?: string }) {
  return (
    <section id={id} className="border-t border-outline-variant py-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-headline text-title-lg text-on-surface">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

const GOOD = ["PUBLISHED", "VERIFIED", "APPROVED", "ACCEPTED", "SELECTED", "ACTIVE", "SUCCESS", "INTERVIEW"];
const BAD = ["REJECTED", "SUSPENDED", "DENIED", "FAILURE", "DECLINED", "DECLINE"];
const WAIT = ["PENDING_APPROVAL", "PENDING", "SUBMITTED", "REQUESTED", "IN_REVIEW", "UNDER_REVIEW", "CHANGES_REQUESTED", "SHORTLISTED", "INTERVIEW_SCHEDULED", "HOLD"];
export const words = (s: string) => {
  const t = s.toLowerCase().replaceAll("_", " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export function Status({ value, label }: { value: string; label?: string }) {
  const tone = GOOD.includes(value) ? "bg-success-container text-on-success-container" : BAD.includes(value) ? "bg-error-container text-on-error-container" : WAIT.includes(value) ? "bg-accent-container text-on-accent-container" : "bg-surface-container-high text-on-surface";
  return <span className={`inline-flex items-center whitespace-nowrap rounded-sm px-2 py-1 font-label text-label-md ${tone}`}>{label ?? words(value)}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-low px-5 py-8 font-body text-body-md text-on-surface-variant">{children}</div>;
}

export function Notice({ tone = "info", children }: { tone?: "info" | "ok" | "err"; children: ReactNode }) {
  const c = tone === "ok" ? "bg-success-container border-success text-on-success-container" : tone === "err" ? "bg-error-container border-error text-on-error-container" : "bg-accent-container border-accent text-on-accent-container";
  return (
    <div className={`flex items-start gap-3 rounded-DEFAULT border p-4 font-body text-body-sm ${c}`}>
      <Icon name={tone === "ok" ? "check_circle" : tone === "err" ? "error" : "info"} className="size-5 shrink-0" />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}

/** A table on wide screens and a labelled list on phones, from the same markup. */
export function Table({ head, rows, caption }: { head: string[]; rows: { key: string; cells: ReactNode[] }[]; caption: string }) {
  return (
    <table className="w-full border-collapse font-body text-body-sm text-on-surface block md:table">
      <caption className="sr-only">{caption}</caption>
      <thead className="hidden md:table-header-group">
        <tr className="border-b border-outline-variant">
          {head.map((h) => (
            <th key={h} scope="col" className="py-3 pr-4 text-left font-label text-label-md text-on-surface-variant">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="block md:table-row-group">
        {rows.map((r) => (
          <tr key={r.key} className="block md:table-row border-b border-outline-variant py-3 md:py-0">
            {r.cells.map((c, i) => (
              <td key={head[i]} className="flex md:table-cell items-baseline justify-between gap-4 py-1 md:py-3.5 md:pr-4 md:align-top">
                <span className="md:hidden shrink-0 font-label text-label-md text-on-surface-variant" aria-hidden="true">
                  {head[i]}
                </span>
                <span className="min-w-0 text-right md:text-left break-words">{c}</span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Pager({ page, total, size = 20, params, path }: { page: number; total: number; size?: number; params: Record<string, string | undefined>; path: string }) {
  const pages = Math.max(1, Math.ceil(total / size));
  const href = (n: number) => `${path}?${new URLSearchParams(Object.entries({ ...params, page: String(n) }).filter((e): e is [string, string] => Boolean(e[1])))}`;
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3 pt-4 font-body text-body-sm text-on-surface-variant">
      <span>
        {total} {total === 1 ? "result" : "results"}
        {pages > 1 && `, page ${page} of ${pages}`}
      </span>
      {pages > 1 && (
        <span className="flex gap-3">
          {page > 1 && <Link className={BTN.secondary} href={href(page - 1)}>Previous</Link>}
          {page < pages && <Link className={BTN.secondary} href={href(page + 1)}>Next</Link>}
        </span>
      )}
    </nav>
  );
}

/** A plain GET form, so a filtered list has its own address and works with Back. */
export function Filters({ q, placeholder, children }: { q?: string; placeholder: string; children?: ReactNode }) {
  return (
    <form method="get" className="flex flex-wrap items-end gap-3 pb-4">
      <label className="flex flex-1 basis-60 flex-col gap-1.5 font-label text-label-md text-on-surface">
        Search
        <input type="search" name="q" defaultValue={q} placeholder={placeholder} className={INPUT} />
      </label>
      {children}
      <button className={BTN.secondary}>Apply filters</button>
    </form>
  );
}

export function Select({ label, name, options, value, all }: { label: string; name: string; options: readonly (readonly [string, string])[]; value?: string; all?: string }) {
  return (
    <label className="flex min-w-40 flex-col gap-1.5 font-label text-label-md text-on-surface">
      {label}
      <select name={name} defaultValue={value ?? ""} className={INPUT}>
        {all !== undefined && <option value="">{all}</option>}
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

type FieldProps = { label: string; name: string; hint?: string; optional?: boolean; rows?: number } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name">;
export function Field({ label, name, hint, optional, rows, className = "", ...rest }: FieldProps) {
  const id = `f-${name}`;
  const a = { id, name, className: `${INPUT} ${className}`, ...(hint ? { "aria-describedby": `${id}-hint` } : {}) };
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="font-label text-label-md text-on-surface">
        {label} {optional && <span className="text-on-surface-variant">(optional)</span>}
      </label>
      {rows ? <textarea {...a} rows={rows} required={rest.required} maxLength={rest.maxLength} defaultValue={rest.defaultValue as string} placeholder={rest.placeholder} /> : <input {...a} {...rest} />}
      {hint && (
        <p id={`${id}-hint`} className="font-body text-body-sm text-on-surface-variant">
          {hint}
        </p>
      )}
    </div>
  );
}

export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-4 font-body text-body-md">
      {items.filter(([, v]) => v !== "" && v !== null && v !== undefined).map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="font-label text-label-md text-on-surface-variant">{k}</dt>
          <dd className="text-on-surface break-words">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const TIME = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "UTC" });
export const When = ({ at, utc }: { at: Date | null | undefined; utc?: boolean }) => (at ? <time dateTime={at.toISOString()}>{utc ? `${TIME.format(at)} UTC` : DATE.format(at)}</time> : <>Not yet</>);
export const size = (n: number) => (n > 1_000_000 ? `${(n / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
