import Link from "next/link";
import { companySection } from "@/cms/sections";
import { getContent } from "@/server/cms";
import { BTN_ACCENT, CONTAINER } from "./styles";

/** Closing navy call to action used on the inner marketing pages. */
export async function CtaBand({ title, text }: { title?: string; text?: string }) {
  const c = await getContent(companySection);
  return (
    <section className="bg-surface py-section" aria-labelledby="cta-title">
      <div className={CONTAINER}>
        <div className="p-8 lg:p-12 rounded-lg bg-primary text-on-primary flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col gap-2 max-w-2xl">
            <h2 id="cta-title" className="font-headline text-headline-md-mobile lg:text-headline-md text-on-primary">
              {title ?? c.ctaTitle}
            </h2>
            <p className="font-body text-body-lg text-primary-container">{text ?? c.ctaLine}</p>
          </div>
          <Link href="/contact" data-event="cta_lets_talk" className={`shrink-0 ${BTN_ACCENT}`}>
            {c.ctaButton}
          </Link>
        </div>
      </div>
    </section>
  );
}
