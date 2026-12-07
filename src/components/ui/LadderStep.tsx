/** "You commit / You keep" engagement ladder. */
export type Rung = { name: string; text: string; commit: string; keep: string; href: string };

export function Ladder({ rungs }: { rungs: Rung[] }) {
  return (
    <ol className="ladder" role="list">
      {rungs.map((r, i) => (
        <li key={r.name} className="ladder-step">
          <span className="mono ladder-index">Step {String(i + 1).padStart(2, "0")}</span>
          <h3 className="h3">{r.name}</h3>
          <p className="muted">{r.text}</p>
          <dl className="ladder-terms">
            <div>
              <dt className="mono">You commit</dt>
              <dd>{r.commit}</dd>
            </div>
            <div>
              <dt className="mono">You keep</dt>
              <dd>{r.keep}</dd>
            </div>
          </dl>
        </li>
      ))}
    </ol>
  );
}
