import type { ReactNode } from "react";
import { Breadcrumb, Eyebrow } from "@/components/company/Breadcrumb";
import { CtaBand } from "@/components/company/CtaBand";
import { companySection, legalSection } from "@/cms/sections";
import { getContent } from "@/server/cms";

export type LegalSection = { id: string; heading: string; body: ReactNode };

/** Stitch legal template shared by the privacy, terms, disclosure and editorial-policy pages. */
export async function LegalPage({
  crumb,
  title,
  lead,
  updated,
  sections,
  ctaTitle = "Questions about this policy?",
}: {
  crumb: string;
  /** Kept for callers; the breadcrumb JSON-LD comes from pageGraph. */
  path?: string;
  title: ReactNode;
  lead: ReactNode;
  /** As printed on the page today, e.g. "July 2026". Omit when the page states no date. */
  updated?: string;
  sections: LegalSection[];
  /** null leaves the CTA band out (the newer Stitch disclosure design has none). */
  ctaTitle?: string | null;
}) {
  const [legal, company] = await Promise.all([getContent(legalSection), getContent(companySection)]);
  const email = company.contactEmail;
  return (
    <>
      <section className="bg-surface py-section">
        <div className="max-w-4xl mx-auto px-5 xl:px-10 flex flex-col gap-8">
          <header className="flex flex-col gap-3 pb-6 border-b border-outline-variant">
            <Breadcrumb current={crumb} />
            <Eyebrow>Legal</Eyebrow>
            <h1 className="font-headline text-display-lg-mobile lg:text-headline-lg text-on-surface text-balance">{title}</h1>
            <p className="font-body text-body-md text-on-surface-variant">
              {lead}
              {updated && (
                <>
                  {" "}
                  Last updated: <time>{updated}</time>.
                </>
              )}
            </p>
          </header>

          <div className="flex flex-col gap-6 font-body text-body-md text-on-surface-variant max-w-prose [&_a]:text-on-surface [&_a]:underline [&_a]:underline-offset-2 [&_a:hover]:text-primary">
            {sections.map((s) => (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="flex flex-col gap-2 scroll-mt-24">
                <h2 id={`${s.id}-h`} className="font-headline text-title-lg text-on-surface">
                  {s.heading}
                </h2>
                {s.body}
              </section>
            ))}
          </div>
        </div>
      </section>
      {ctaTitle !== null && (
        <CtaBand title={ctaTitle} text={legal.ctaText.replaceAll("{email}", email)} href={`mailto:${email}`} label={legal.ctaButton} secondary={{ href: "/contact", label: legal.ctaSecondary }} />
      )}
    </>
  );
}
