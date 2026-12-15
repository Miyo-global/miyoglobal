"use client";

import { useId, useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { CITIES, SECTORS } from "@/lib/jobs";
import { SampleBadge } from "./SampleBadge";
import type { Role } from "./types";

const PAGE = 9;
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
  const pickableCount = roles.filter((r) => r.pickable).length;
  const [showAll, setShowAll] = useState(false);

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
  const visible = showAll || filtered ? shown : shown.slice(0, PAGE);
  const hidden = shown.length - visible.length;
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const status = !filtered
    ? pickableCount
      ? `${plural(realCount, "open position")}${sampleCount ? ` and ${plural(sampleCount, "sample role")}` : ""}. Pick a role to see the full description and pre-fill the ${formName} form.`
      : `${plural(sampleCount, "sample role")}, shown for illustration only. Sample roles cannot be ${formName === "referral" ? "referred" : "applied for"}.`
    : shown.length
      ? `${shown.length} of ${roles.length} positions match.`
      : "No positions match that search. Try a different role, location or sector.";

  return (
    <div className="flex flex-col gap-4">
      <p className="font-body text-body-sm text-on-surface-variant" role="status" aria-live="polite">
        {status}
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr_1fr] gap-3 items-end">
        <div className="relative self-end">
          <label htmlFor={`${uid}-q`} className="sr-only">
            Search open positions
          </label>
          <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 size-5 text-on-surface-variant pointer-events-none" />
          <input id={`${uid}-q`} type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" placeholder="Search by role, skill, city or job ID" className={`${field} pl-10 pr-4 py-2.5`} />
        </div>
        <div className="contents">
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

      <ul id="open-roles" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" aria-label="Open positions" tabIndex={-1}>
        {visible.map((r) => {
          const on = r.id === selectedId;
          return (
            <li key={r.id} className="flex">
              <button
                type="button"
                onClick={() => onOpen(r)}
                aria-haspopup="dialog"
                className={`w-full flex flex-col text-left p-5 rounded-lg border transition-colors duration-state-change ${
                  on ? "bg-surface border-primary ring-1 ring-primary" : "bg-surface border-outline-variant hover:border-primary hover:shadow-sm"
                }`}
              >
                <span className="flex items-center gap-2 mb-2">
                  <span className="font-label text-label-sm text-on-surface-variant">ID {r.ref}</span>
                  {r.isSample && <SampleBadge />}
                </span>
                <span className="font-headline text-title-lg text-on-surface">{r.title}</span>
                <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-body text-body-sm text-on-surface-variant">
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name="location_on" className="size-4 shrink-0" />
                    {r.location}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name="work" className="size-4 shrink-0" />
                    {r.sectorName}
                  </span>
                </span>
                {r.summary && r.summary !== r.title && <span className="mt-3 block font-body text-body-sm text-on-surface-variant line-clamp-3">{r.summary}</span>}
                <span className="mt-auto pt-4 flex items-center justify-between gap-3">
                  <span className="font-label text-label-md text-primary underline underline-offset-4">View details</span>
                  {on ? (
                    <span className="inline-flex items-center gap-1 font-label text-label-md text-success">
                      <Icon name="check_circle" className="size-5" />
                      Selected
                    </span>
                  ) : (
                    r.pickable && <span aria-hidden="true" className="font-label text-label-md text-on-surface-variant">{formName === "referral" ? "Refer for this role" : "Apply for this role"} →</span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="self-center inline-flex items-center justify-center px-6 py-3 rounded-DEFAULT bg-surface text-on-surface border border-outline-variant font-label text-label-lg hover:bg-surface-container-low"
        >
          Show all {shown.length} roles
        </button>
      )}
    </div>
  );
}
