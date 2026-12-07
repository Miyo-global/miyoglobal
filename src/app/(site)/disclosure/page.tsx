import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { LegalPage, type LegalSection } from "@/components/legal/LegalPage";
import { defineMeta, pageGraph, type PageDef } from "@/lib/meta";

const def: PageDef = {
  path: "/disclosure",
  title: "Disclosure of Commercial Relationships | MIYO Global",
  description: "How MIYO Global handles commercial relationships in its content: articles may mention our own staffing and digital services, and we take no paid placements.",
  crumbs: [{ name: "Disclosure", href: "/disclosure" }],
  og: { title: "Disclosure", eyebrow: "Legal" },
};

export const metadata = defineMeta(def);

const sections: LegalSection[] = [
  { id: "we-sell-the-services-we-write-about", heading: "1. We sell the services we write about", body: <p>MIYO Global provides staffing and digital delivery services. Blog articles may mention those services and link to our own service pages.</p> },
  { id: "no-paid-placements", heading: "2. No paid placements", body: <p>We do not publish paid placements or accept payment to mention third parties in our articles.</p> },
  {
    id: "further-reading",
    heading: "3. Further reading",
    body: (
      <p>
        See our <Link href="/editorial-policy">Editorial Policy</Link> for how articles are written, reviewed and corrected.
      </p>
    ),
  },
];

export default function DisclosurePage() {
  return (
    <>
      <JsonLd data={pageGraph(def)} />
      <LegalPage
        crumb="Disclosure"
        path={def.path}
        title={
          <>
            Our <em>Disclosure</em>
          </>
        }
        lead="How commercial relationships affect what we publish."
        updated="November 2026"
        sections={sections}
        ctaTitle="Questions about this disclosure?"
      />
    </>
  );
}
