/** The MIYO wordmark, the same drawing as on the homepage. "YO" takes the text colour around it. */
export function Logo({ className = "h-8 w-auto", label = "MIYO Global" }: { className?: string; label?: string }) {
  return (
    <svg role="img" aria-label={label} viewBox="13 12 1574 790" className={className}>
      <circle cx="408" cy="407" r="395" className="fill-accent" />
      <path className="fill-primary" d="M161 191H267L377 406 487 191H594V592H515V298L376 563 237 298V592H161ZM635 191H719V592H635Z" />
      <path fill="currentColor" fillRule="evenodd" d="M800 199H891L998 366 1106 199H1193L1036 436V583H956V436ZM1180 391a204 198 0 1 0 408 0a204 198 0 1 0-408 0ZM1262 391a122 125 0 1 0 244 0a122 125 0 1 0-244 0Z" />
    </svg>
  );
}
