"use client";

import Link from "next/link";
import { CONTACT_EMAIL } from "@/content/site";

/** 500: a calm message and the generic email. */
export default function SiteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="bg-surface py-section-lg">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col gap-6">
        <span className="font-label text-label-sm uppercase text-on-surface-variant">Error 500</span>
        <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-on-surface max-w-3xl text-balance">Something went wrong on our side.</h1>
        <p className="font-body text-body-lg text-on-surface-variant max-w-2xl">
          Please try again. If it keeps happening, email{" "}
          <a className="text-on-surface underline underline-offset-2 hover:text-primary" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>{" "}
          and we will help directly.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center justify-center px-6 py-3.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90 transition-opacity duration-state-change"
          >
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center px-6 py-3.5 rounded-DEFAULT border border-outline-variant bg-surface text-on-surface font-label text-label-lg hover:border-outline transition-colors duration-state-change"
          >
            Back to home
          </Link>
        </div>
      </div>
    </section>
  );
}
