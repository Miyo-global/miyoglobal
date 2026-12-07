"use client";

import Link from "next/link";
import { CONTACT_EMAIL } from "@/content/site";

/** 500: a calm message and the generic email. */
export default function SiteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="section">
      <div className="wrap">
        <p className="eyebrow mono">Error 500</p>
        <h1 className="display">
          Something went wrong <em>on our side.</em>
        </h1>
        <p className="lead" style={{ marginBlockStart: "var(--s-5)" }}>
          Please try again. If it keeps happening, email{" "}
          <a className="link" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>{" "}
          and we will help directly.
        </p>
        <div className="row" style={{ marginBlockStart: "var(--s-6)" }}>
          <button type="button" className="btn btn-primary" onClick={reset}>
            <span>Try again</span>
          </button>
          <Link className="btn btn-ghost" href="/">
            <span>Back to home</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
