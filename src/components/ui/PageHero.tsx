import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "./Breadcrumbs";
import { Eyebrow } from "./Eyebrow";

/** Inner-page masthead: breadcrumbs, eyebrow, H1 (italic emphasis allowed once), lead, optional actions and aside. */
export function PageHero({
  crumbs,
  eyebrow,
  title,
  lead,
  actions,
  aside,
  navy,
}: {
  crumbs: Crumb[];
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  actions?: ReactNode;
  aside?: ReactNode;
  navy?: boolean;
}) {
  return (
    <section className={`page-hero${navy ? " on-navy page-hero-navy" : ""}`}>
      <div className="wrap">
        <Breadcrumbs items={crumbs} onNavy={navy} />
        <div className={`page-hero-grid${aside ? " has-aside" : ""}`}>
          <div>
            <Eyebrow>{eyebrow}</Eyebrow>
            <h1 className="display page-hero-title rise">{title}</h1>
            {lead && <p className="lead page-hero-lead">{lead}</p>}
            {actions && <div className="row page-hero-actions">{actions}</div>}
          </div>
          {aside && <div className="page-hero-aside">{aside}</div>}
        </div>
      </div>
    </section>
  );
}
