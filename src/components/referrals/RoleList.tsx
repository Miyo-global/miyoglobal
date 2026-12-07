"use client";

import { useId, useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { CITIES, SECTORS } from "@/lib/jobs";
import { SampleBadge } from "./SampleBadge";
import type { Role } from "./types";

const field = "w-full rounded-DEFAULT bg-surface border border-outline-variant text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary";

type Props = {
  roles: Role[];
  selectedId: string;
  onOpen: (role: Role) => void;
  /** Which form the list fills: "referral" (default) or "application". */
  formName?: string;
};

/** Searchable, filterable list of open mandates. Clicking a role selects it for the referral and opens its full description. */
export function RoleList({ roles, selectedId, onOpen, formName = "referral" }: Props) {
  const uid = useId();
  const [q, setQ] = useState("");
  const [city, setCity] = useState("");
  const [sector, setSector] = useState("");

  const cityOptions = useMemo(() => CITIES.filter((c) => roles.some((r) => r.cities.includes(c.slug))), [roles]);
  const sectorOptions = useMemo(() => SECTORS.filter((s) => roles.some((r) => r.sector === s.slug)), [roles]);
  const realCount = roles.filter((r) => !r.isSample).length;
  const sampleCount = roles.length - realCount;

  const shown = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    return roles.filter((r) => {
      if (city && !r.cities.includes(city as Role["cities"][number])) return false;
      if (sector && r.sector !== sector) return false;
      if (!terms.length) return true;
      const hay = `${r.title} ${r.location} ${r.ref} ${r.text}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }, [roles, q, city, sector]);

  const filtered = Boolean(q.trim() || city || sector);
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const status = !filtered
    ? realCount
      ? `${plural(realCount, "open position")}${sampleCount ? ` and ${plural(sampleCount, "sample role")}` : ""}. Search or select a mandate below to pre-fill the ${formName} form.`
      : `${plural(sampleCount, "sample role")}, shown for illustration only. Sample roles cannot be ${formName === "referral" ? "referred" : "applied for"}.`
    : shown.length
      ? `${shown.length} of ${roles.length} positions match.`
      : "No positions match that search. Try a different role, location or sector.";

  return (
    <div className="flex flex-col gap-4">
      <p className="font-body text-body-sm text-on-surface-variant" role="status" aria-live="polite">
        {status}
      </p>

      <div className="flex flex-col gap-3">
        <div className="relative">
          <label htmlFor={`${uid}-q`} className="sr-only">
            Search open positions
          </label>
          <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 size-5 text-on-surface-variant pointer-events-none" />
          <input id={`${uid}-q`} type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" placeholder="Search by role, skill, city or job ID" className={`${field} pl-10 pr-4 py-2.5`} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${uid}-city`} className="font-label text-label-md text-on-surface">
              Location
            </label>
            <select id={`${uid}-city`} value={city} onChange={(e) => setCity(e.target.value)} className={`${field} px-3 py-2.5`}>
              <option value="">All locations</option>
              {cityOptions.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${uid}-sector`} className="font-label text-label-md text-on-surface">
              Sector
            </label>
            <select id={`${uid}-sector`} value={sector} onChange={(e) => setSector(e.target.value)} className={`${field} px-3 py-2.5`}>
              <option value="">All sectors</option>
              {sectorOptions.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        {filtered && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              setCity("");
              setSector("");
            }}
            className="self-start font-label text-label-md text-primary underline underline-offset-4 hover:no-underline py-1"
          >
            Clear search and filters
          </button>
        )}
      </div>

      <ul id="open-roles" className="flex flex-col gap-3 max-h-[540px] overflow-y-auto pr-1" aria-label="Open positions" tabIndex={-1}>
        {shown.map((r) => {
          const on = r.id === selectedId;
          return (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => onOpen(r)}
                aria-haspopup="dialog"
                className={`w-full text-left p-4 rounded-lg border transition-colors duration-state-change ${
                  on ? "bg-surface border-primary ring-1 ring-primary" : "bg-surface-container-low border-outline-variant hover:border-primary"
                }`}
              >
                <span className="flex items-start justify-between gap-3 mb-1">
                  <span className="font-headline text-title-md text-on-surface">{r.title}</span>
                  <span className="flex shrink-0 items-center gap-2 pt-1">
                    {r.isSample && <SampleBadge />}
                    <span className="font-label text-label-sm text-on-surface-variant">ID {r.ref}</span>
                  </span>
                </span>
                <span className="flex items-center gap-1.5 font-body text-body-sm text-on-surface-variant">
                  <Icon name="location_on" className="size-4 shrink-0" />
                  {r.location}
                </span>
                {r.summary && r.summary !== r.title && <span className="mt-1.5 block font-body text-body-sm text-on-surface-variant line-clamp-2">{r.summary}</span>}
                <span className="mt-2 flex items-center justify-between gap-3">
                  <span className="font-label text-label-md text-primary underline underline-offset-4">View full description</span>
                  {on && (
                    <span className="inline-flex items-center gap-1 font-label text-label-md text-success">
                      <Icon name="check_circle" className="size-5" />
                      Selected
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
