"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useUi } from "../../../ui";
import { promoteAction } from "../actions";

type Row = { key: string; label: string; state: string; changed: boolean; staging: string; production: string };

export function PromoteForm({ rows }: { rows: Row[] }) {
  const ui = useUi();
  const router = useRouter();
  const [picked, setPicked] = useState(() => new Set(rows.filter((r) => r.changed).map((r) => r.key)));
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const changed = rows.filter((r) => r.changed).length;

  async function submit() {
    if (!picked.size) return;
    if (!(await ui.confirm(`Send ${picked.size} section${picked.size === 1 ? "" : "s"} to the live production site now?`, "Promote"))) return;
    setError("");
    start(async () => {
      const res = await promoteAction([...picked]);
      if (!res.ok) return setError(res.error);
      ui.toast(res.message ?? "Promoted");
      router.refresh();
    });
  }

  return (
    <>
      <p className="muted">{changed ? `${changed} section${changed === 1 ? " differs" : "s differ"} from production.` : "Production already matches staging."}</p>
      <table className="table">
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">Include</span>
            </th>
            <th scope="col">Section</th>
            <th scope="col">Status</th>
            <th scope="col">Staging published</th>
            <th scope="col">Production published</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <td>
                <input
                  type="checkbox"
                  aria-label={`Include ${r.label}`}
                  checked={picked.has(r.key)}
                  disabled={!r.changed || pending}
                  onChange={(e) =>
                    setPicked((s) => {
                      const next = new Set(s);
                      if (e.target.checked) next.add(r.key);
                      else next.delete(r.key);
                      return next;
                    })
                  }
                />
              </td>
              <td>{r.label}</td>
              <td>{r.state}</td>
              <td className="muted small">{r.staging}</td>
              <td className="muted small">{r.production}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="row end mt">
        <button type="button" className="btn primary" onClick={submit} disabled={pending || !picked.size}>
          {pending ? "Promoting…" : `Promote ${picked.size || ""} to production`}
        </button>
      </div>
    </>
  );
}
