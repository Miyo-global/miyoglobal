import Link from "next/link";
import type { ReactNode } from "react";
import { STATUS_BADGE, type PortalStatus } from "@/lib/portal";

export function StatusBadge({
  status,
  label,
  className = "px-3 py-1",
}: {
  status: PortalStatus;
  label: string;
  className?: string;
}) {
  return (
    <span
      className={`${className} rounded-full font-label text-label-sm ${STATUS_BADGE[status] ?? STATUS_BADGE.under_review}`}
    >
      {label}
    </span>
  );
}

/** The dashboard's applications table, reused for referrals. Cells are pre-rendered; an empty list shows one neutral row. */
export function AppTable({
  title,
  count,
  head,
  rows,
  empty,
  id,
}: {
  id?: string;
  title: string;
  count: string;
  head: string[];
  rows: { key: string; cells: ReactNode[] }[];
  empty: string;
}) {
  return (
    <section id={id} className="rounded-lg bg-surface border border-outline-variant overflow-hidden scroll-mt-28">
      <div className="px-6 py-5 border-b border-outline-variant flex items-center justify-between gap-4">
        <h2 className="font-headline text-title-lg text-on-surface">{title}</h2>
        <span className="font-body text-body-sm text-on-surface-variant">
          {count}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse font-body text-body-sm">
          <thead className="bg-surface-container border-b border-outline-variant">
            <tr>
              {head.map((h) => (
                <th
                  key={h}
                  className="px-6 py-3.5 font-semibold text-on-surface"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {rows.length ? (
              rows.map((r) => (
                <tr key={r.key}>
                  {r.cells.map((c, i) => (
                    <td
                      key={i}
                      className={`px-6 py-4 ${i === 0 ? "font-medium text-on-surface tabular-nums" : ""}`}
                    >
                      {c}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={head.length}
                  className="px-6 py-4 text-on-surface-variant"
                >
                  {empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export const linkCls = "font-label text-label-md text-on-surface underline";
