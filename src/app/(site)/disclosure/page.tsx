import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { LegalPage, type LegalSection } from "@/components/legal/LegalPage";
import { legalSection } from "@/cms/sections";
import { defineMeta, pageGraph, type PageDef } from "@/lib/meta";
import { getContent } from "@/server/cms";

const def: PageDef = {
  path: "/disclosure",
  title: "Disclosure of Commercial Relationships | MIYO Global",
  description: "How MIYO Global handles commercial relationships in its content: articles may mention our own staffing and digital services, and we take no paid placements.",
  crumbs: [{ name: "Disclosure", href: "/disclosure" }],
  og: { title: "Disclosure", eyebrow: "Legal" },
};

export async function generateMetadata() {
  const c = (await getContent(legalSection)).disclosure;
  return defineMeta({ ...def, title: c.metaTitle, description: c.metaDescription });
}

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

export default async function DisclosurePage() {
  const c = (await getContent(legalSection)).disclosure;
  return (
    <>
      <JsonLd data={pageGraph({ ...def, title: c.metaTitle, description: c.metaDescription })} />
      <LegalPage
        crumb="Disclosure"
        path={def.path}
        title={c.title}
        lead={c.lead}
        updated={c.updated}
        sections={sections}
        ctaTitle={null}
      />
    </>
  );
}
