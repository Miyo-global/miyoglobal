import { ButtonLink } from "./Button";

/** Analytics event by destination, so a relabelled button never reports the wrong event. */
const eventFor = (href: string) => (href === "/employers/request-talent" ? "cta_request_talent" : href === "/jobs" ? "cta_search_jobs" : undefined);

/** The one closing CTA on every page. */
export function CtaSlab({
  title = "Ready to build your team?",
  text = "Start with a pilot role, a managed pod, or a GCC conversation. We come back with a plan and ramp-up timelines, fast.",
  primary = { href: "/employers/request-talent", label: "Request talent" },
  secondary = { href: "/jobs", label: "Search jobs" },
}: {
  title?: string;
  text?: string;
  primary?: { href: string; label: string };
  secondary?: { href: string; label: string } | null;
}) {
  return (
    <section className="cta-slab" aria-labelledby="cta-slab-title">
      <div className="wrap cta-slab-inner">
        <h2 id="cta-slab-title" className="h2">
          {title}
        </h2>
        <div className="cta-slab-aside">
          <p className="lead">{text}</p>
          <div className="row">
            <ButtonLink href={primary.href} variant="primary" data-event={eventFor(primary.href)}>
              {primary.label}
            </ButtonLink>
            {secondary && (
              <ButtonLink href={secondary.href} variant="secondary" data-event={eventFor(secondary.href)}>
                {secondary.label}
              </ButtonLink>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
