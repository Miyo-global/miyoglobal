"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";

export type BoardCard = {
  slug: string;
  ref: string;
  title: string;
  posted: string | null;
  department: string;
  location: string;
  cities: { slug: string; name: string }[];
  type: string | null;
  workMode: string | null;
  experience: string | null;
  summary: string;
};

const select = "px-3 py-2 rounded-DEFAULT bg-surface border border-outline-variant text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary";
const uniq = (xs: (string | null)[]) => [...new Set(xs.filter((x): x is string => Boolean(x)))].sort();

/** Stitch "Published mandates": search and four filters over the live board, filtered in the browser like the design. */
export function JobBoard({ jobs, base = "/careers", applied }: { jobs: BoardCard[]; base?: string; applied?: Record<string, string> }) {
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [loc, setLoc] = useState("");
  const [type, setType] = useState("");
  const [work, setWork] = useState("");

  const depts = useMemo(() => uniq(jobs.map((j) => j.department)), [jobs]);
  const locs = useMemo(() => [...new Map(jobs.flatMap((j) => j.cities).map((c) => [c.slug, c.name])).entries()].sort((a, b) => a[1].localeCompare(b[1])), [jobs]);
  const types = useMemo(() => uniq(jobs.map((j) => j.type)), [jobs]);
  const works = useMemo(() => uniq(jobs.map((j) => j.workMode)), [jobs]);

  const needle = q.trim().toLowerCase();
  const shown = jobs.filter(
    (j) =>
      (!dept || j.department === dept) &&
      (!loc || j.cities.some((c) => c.slug === loc)) &&
      (!type || j.type === type) &&
      (!work || j.workMode === work) &&
      (!status || (status === "applied") === Boolean(applied?.[j.ref])) &&
      (!needle || [j.ref, j.title, j.department, j.location, j.type, j.workMode, j.summary].join(" ").toLowerCase().includes(needle)),
  );

  const reset = () => [setQ, setDept, setLoc, setType, setWork, setStatus].forEach((f) => f(""));
  const filtered = Boolean(q || dept || loc || type || work || status);
  const appliedCount = applied ? jobs.filter((j) => applied[j.ref]).length : 0;

  return (
    <>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div className="flex flex-col gap-2">
          <span className="font-label text-label-sm uppercase text-on-surface-variant">Open positions</span>
          <h2 className="font-headline text-headline-md-mobile lg:text-headline-md text-on-surface">Published mandates</h2>
        </div>
        <span className="font-body text-body-sm text-on-surface-variant tabular-nums" aria-live="polite">
          Showing {shown.length} active position{shown.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className={`p-5 rounded-lg bg-surface-container-low border border-outline-variant mb-8 grid grid-cols-1 sm:grid-cols-2 gap-4 ${applied ? "lg:grid-cols-7" : "lg:grid-cols-6"}`}>
        <div className="lg:col-span-2 relative">
          <Icon name="search" className="size-[18px] absolute left-3 top-2.5 text-on-surface-variant pointer-events-none" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search title, skill, or Job ID..."
            aria-label="Search open positions"
            className="w-full pl-10 pr-3.5 py-2 rounded-DEFAULT bg-surface border border-outline-variant text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
          />
        </div>
        <select aria-label="Filter by department" value={dept} onChange={(e) => setDept(e.target.value)} className={select}>
          <option value="">All Departments</option>
          {depts.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
        <select aria-label="Filter by location" value={loc} onChange={(e) => setLoc(e.target.value)} className={select}>
          <option value="">All Locations</option>
          {locs.map(([slug, name]) => (
            <option key={slug} value={slug}>
              {name}
            </option>
          ))}
        </select>
        <select aria-label="Filter by employment type" value={type} onChange={(e) => setType(e.target.value)} className={select}>
          <option value="">All Job Types</option>
          {types.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select aria-label="Filter by work arrangement" value={work} onChange={(e) => setWork(e.target.value)} className={select}>
          <option value="">All Arrangements</option>
          {works.map((w) => (
            <option key={w}>{w}</option>
          ))}
        </select>
        {applied && (
          <select aria-label="Filter by application status" value={status} onChange={(e) => setStatus(e.target.value)} className={select}>
            <option value="">All Roles</option>
            <option value="open">Not Applied</option>
            <option value="applied">Applied ({appliedCount})</option>
          </select>
        )}
      </div>

      {shown.length === 0 && (
        <div className="p-10 rounded-lg bg-surface border border-outline-variant flex flex-col items-center gap-3 text-center">
          <p className="font-body text-body-md text-on-surface-variant">No roles match these filters.</p>
          {filtered && (
            <button type="button" onClick={reset} className="px-4 py-2 rounded-DEFAULT bg-surface text-on-surface border border-outline-variant font-label text-label-md hover:bg-surface-container-low">
              Clear filters
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        {shown.map((j) => (
          <article key={j.slug} className="h-full p-6 rounded-lg bg-surface border border-outline-variant flex flex-col justify-between gap-5 hover:border-primary transition-colors">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">ID {j.ref}</span>
                {j.posted && <span className="font-body text-body-sm text-on-surface-variant">Posted {j.posted}</span>}
              </div>
              <h3 className="font-headline text-title-lg text-on-surface">{j.title}</h3>
              <div className="flex flex-wrap gap-2 font-body text-body-sm text-on-surface-variant">
                {[j.department, j.location, j.type, j.workMode, j.experience]
                  .filter(Boolean)
                  .flatMap((m, i) => [...(i ? [<span key={`d${i}`}>·</span>] : []), <span key={i}>{m}</span>])}
              </div>
              <p className="font-body text-body-sm text-on-surface-variant">{j.summary}</p>
            </div>
            <div className="flex items-center justify-between gap-3 pt-4 border-t border-outline-variant">
              <Link href={`${base}/${j.slug}`} className="font-label text-label-md text-on-surface hover:underline">
                View details
              </Link>
              {applied?.[j.ref] ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-DEFAULT bg-success-container text-on-success-container font-label text-label-md">
                  <Icon name="check_circle" className="size-[18px]" /> Applied
                </span>
              ) : (
                <Link href={`${base}/${j.slug}/apply`} className="px-4 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:opacity-90">
                  Apply Now
                </Link>
              )}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
