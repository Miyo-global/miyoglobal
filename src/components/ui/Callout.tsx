import type { ReactNode } from "react";
import { CONTACT_EMAIL, RECRUITMENT_NOTICE } from "@/content/site";

export function Callout({ title, children, tone = "notice" }: { title: string; children: ReactNode; tone?: "notice" | "info" }) {
  return (
    <aside className={`callout callout-${tone}`} aria-label={title}>
      <p className="mono callout-title">{title}</p>
      <div className="callout-body">{children}</div>
    </aside>
  );
}

/** The anti-fraud recruitment notice, verbatim, shown wherever candidates are. */
export function FraudNotice() {
  const [before, after] = RECRUITMENT_NOTICE.split(CONTACT_EMAIL);
  return (
    <Callout title="Recruitment notice">
      <p>
        {before}
        <a className="link" href={`mailto:${CONTACT_EMAIL}`}>
          {CONTACT_EMAIL}
        </a>
        {after}
      </p>
    </Callout>
  );
}
