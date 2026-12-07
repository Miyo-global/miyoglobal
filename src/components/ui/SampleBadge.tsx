/** The visible marker for illustrative content (spec section 10). */
export function SampleBadge({ label = "Sample" }: { label?: string }) {
  return (
    <span className="sample-badge mono" title="Illustrative sample, not real data">
      {label}
    </span>
  );
}
