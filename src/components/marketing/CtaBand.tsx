import Link from "next/link";
import { CTA_LINE } from "@/content/site";
import { BTN_ACCENT, CONTAINER } from "./styles";

/** Closing navy call to action used on the inner marketing pages. */
export function CtaBand({ title = "Ready to build your team?", text = CTA_LINE }: { title?: string; text?: string }) {
  return (
    <section className="bg-surface py-section" aria-labelledby="cta-title">
      <div className={CONTAINER}>
        <div className="p-8 lg:p-12 rounded-lg bg-primary text-on-primary flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col gap-2 max-w-2xl">
            <h2 id="cta-title" className="font-headline text-headline-md-mobile lg:text-headline-md text-on-primary">
              {title}
            </h2>
            <p className="font-body text-body-lg text-primary-container">{text}</p>
          </div>
          <Link href="/contact" data-event="cta_lets_talk" className={`shrink-0 ${BTN_ACCENT}`}>
            Let&apos;s Talk
          </Link>
        </div>
      </div>
    </section>
  );
}
