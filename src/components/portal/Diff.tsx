const show = (v: unknown): string => (v === null || v === undefined || v === "" ? "Empty" : Array.isArray(v) ? (v.length ? v.map(show).join("\n") : "Empty") : typeof v === "object" ? JSON.stringify(v, null, 2) : typeof v === "boolean" ? (v ? "Yes" : "No") : String(v));
const label = (k: string) => k.replace(/([A-Z])/g, " $1").toLowerCase().replace(/^./, (c) => c.toUpperCase());

/** Old and new values side by side, for the fields that changed. */
export function Diff({ fields, before, after }: { fields: string[]; before: Record<string, unknown> | null; after: Record<string, unknown> | null }) {
  if (!fields.length) return null;
  if (!before && !after) return <p className="font-body text-body-sm text-on-surface-variant">Changed: {fields.map(label).join(", ")}. Values are personal data, so they are not stored here.</p>;
  return (
    <dl className="flex flex-col gap-4">
      {fields.map((k) => (
        <div key={k}>
          <dt className="font-label text-label-md text-on-surface">{label(k)}</dt>
          <dd className="mt-1 grid gap-2 font-body text-body-sm md:grid-cols-2">
            {([["Before", before?.[k], "border-error"], ["After", after?.[k], "border-success"]] as const).map(([w, v, c]) => (
              <div key={w} className={`min-w-0 rounded-DEFAULT border-l-2 bg-surface-container-low p-3 ${c}`}>
                <span className="font-label text-label-md text-on-surface-variant">{w}</span>
                <p className="mt-1 max-h-72 overflow-y-auto whitespace-pre-wrap break-words text-on-surface">{show(v)}</p>
              </div>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
