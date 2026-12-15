import { JsonLd } from "@/components/JsonLd";
import { LegalPage, type LegalSection } from "@/components/legal/LegalPage";
import { legalSection } from "@/cms/sections";
import { defineMeta, pageGraph, type PageDef } from "@/lib/meta";
import { getContent } from "@/server/cms";

const def: PageDef = {
  path: "/terms",
  title: "Website Terms of Use for miyoglobal.com | MIYO Global",
  description: "The terms that apply when you use the MIYO Global website: information-only content, intellectual property, acceptable use and external links.",
  crumbs: [{ name: "Terms of Use", href: "/terms" }],
  og: { title: "Terms of Use", eyebrow: "Legal" },
};

export async function generateMetadata() {
  const c = (await getContent(legalSection)).terms;
  return defineMeta({ ...def, title: c.metaTitle, description: c.metaDescription });
}

const sections: LegalSection[] = [
  { id: "using-this-site", heading: "1. Using this site", body: <p>This website gives general information about MIYO Global and its services. By using it you agree to these terms. If you do not agree, please do not use the site.</p> },
  { id: "information-only", heading: "2. Information only", body: <p>Content on this site, including blog articles, is general information and not professional, legal or financial advice. Services are governed by a separate written agreement.</p> },
  { id: "intellectual-property", heading: "3. Intellectual property", body: <p>Text, images and branding on this site belong to MIYO Global or its licensors. You may share links to our pages; please ask before reusing content.</p> },
  { id: "acceptable-use", heading: "4. Acceptable use", body: <p>Do not misuse the site, attempt to disrupt it, submit false information through its forms, or attempt to access areas that are not public.</p> },
  { id: "external-links", heading: "5. External links", body: <p>We link to other websites for reference. We do not control them and are not responsible for their content.</p> },
  {
    id: "changes-and-contact",
    heading: "6. Changes and contact",
    body: (
      <p>
        We may update these terms and will change the date above when we do. Questions: <a href="mailto:staffing@miyoglobal.com">staffing@miyoglobal.com</a>.
      </p>
    ),
  },
];

export default async function TermsPage() {
  const c = (await getContent(legalSection)).terms;
  return (
    <>
      <JsonLd data={pageGraph({ ...def, title: c.metaTitle, description: c.metaDescription })} />
      <LegalPage
        crumb="Terms of Use"
        path={def.path}
        title={c.title}
        lead={c.lead}
        updated={c.updated}
        sections={sections}
        ctaTitle={c.ctaTitle}
      />
    </>
  );
}
