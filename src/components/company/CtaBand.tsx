import Link from "next/link";
import { companySection } from "@/cms/sections";
import { getContent } from "@/server/cms";

/** Navy CTA band used at the foot of company pages. */
export async function CtaBand({
  title: titleProp,
  text: textProp,
  href = "/contact",
  label: labelProp,
  secondary,
}: {
  title?: string;
  text?: string;
  href?: string;
  label?: string;
  secondary?: { href: string; label: string };
}) {
  const c = await getContent(companySection);
  const title = titleProp ?? c.ctaTitle;
  const text = textProp ?? c.ctaLine;
  const label = labelProp ?? c.ctaButton;
  const external = href.startsWith("mailto:");
  const cls = "inline-flex items-center justify-center px-6 py-3.5 rounded-DEFAULT bg-accent text-on-accent font-label text-label-lg hover:opacity-90 transition-opacity duration-state-change";
  return (
    <section className="bg-surface py-section" aria-labelledby="cta-band-title">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="p-8 lg:p-12 rounded-lg bg-primary text-on-primary flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col gap-2 max-w-2xl">
            <h2 id="cta-band-title" className="font-headline text-headline-md-mobile lg:text-headline-md text-on-primary">
              {title}
            </h2>
            <p className="font-body text-body-lg text-primary-container">{text}</p>
          </div>
          <div className="shrink-0 flex flex-col sm:flex-row gap-3">
            {external ? (
              <a href={href} className={cls}>
                {label}
              </a>
            ) : (
              <Link href={href} className={cls}>
                {label}
              </Link>
            )}
            {secondary && (
              <Link
                href={secondary.href}
                className="inline-flex items-center justify-center px-6 py-3.5 rounded-DEFAULT border border-primary-container text-on-primary font-label text-label-lg hover:bg-on-primary hover:text-primary transition-colors duration-state-change"
              >
                {secondary.label}
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
