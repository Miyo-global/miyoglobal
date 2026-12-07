/** Day-counted process timeline. Only states "about two weeks" (the published claim); no other durations. */
export function Timeline({
  steps,
  variant = "paper",
  axis,
  label,
}: {
  steps: readonly { step: string; text: string }[];
  variant?: "paper" | "navy";
  axis?: { start: string; end: string };
  label: string;
}) {
  return (
    <div className={`timeline timeline-${variant}`}>
      {axis && (
        <div className="timeline-axis mono" aria-hidden="true">
          <span>{axis.start}</span>
          <span className="timeline-axis-line" />
          <span>{axis.end}</span>
        </div>
      )}
      <ol className="timeline-steps" role="list" aria-label={label}>
        {steps.map((s, i) => (
          <li key={s.step} className="timeline-step">
            <span className="mono timeline-index">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="h4 timeline-name">{s.step}</h3>
            <p className="timeline-text">{s.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
