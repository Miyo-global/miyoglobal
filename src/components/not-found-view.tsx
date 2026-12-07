import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { SITE_NAME } from "@/lib/seo";

export const notFoundMetadata: Metadata = {
  title: { absolute: `Page not found | ${SITE_NAME}` },
  robots: { index: false, follow: false },
};

export function NotFoundView() {
  return (
    <section className="b-404">
      <div className="wrap">
        <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Not found", href: "/blog" }]} />
        <div className="b-404-grid">
          <p className="mono b-404-code" aria-hidden="true">
            404
          </p>
          <div>
            <h1 className="display">
              This page is <em>not here.</em>
            </h1>
            <p className="lead">The article or listing you were looking for does not exist or has moved.</p>
            <div className="row b-404-actions">
              <ButtonLink href="/blog">Browse the journal</ButtonLink>
              <ButtonLink href="/insights" variant="ghost">
                Go to insights
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
