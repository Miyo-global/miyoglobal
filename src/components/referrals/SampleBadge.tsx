/** Marks a staging-only sample role. Sample roles are not open mandates and cannot be referred. */
export function SampleBadge() {
  return <span className="inline-flex items-center px-2 py-0.5 rounded-sm bg-accent-container text-on-accent-container font-label text-label-sm uppercase">Sample</span>;
}
