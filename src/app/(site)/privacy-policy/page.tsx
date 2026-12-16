import { JsonLd } from "@/components/JsonLd";
import { LegalPage } from "@/components/legal/LegalPage";
import { PRIVACY_SECTIONS } from "@/components/legal/privacy-sections";
import { legalSection } from "@/cms/sections";
import { defineMeta, pageGraph, type PageDef } from "@/lib/meta";
import { getContent } from "@/server/cms";

const def: PageDef = {
  path: "/privacy-policy",
  title: "Privacy & Cookie Policy for miyoglobal.com | MIYO Global",
  description:
    "How MIYO Global collects, uses and protects what you submit through this website's contact form, how cookies and local storage are used, and your data rights.",
  crumbs: [{ name: "Privacy & Cookies", href: "/privacy-policy" }],
  og: { title: "Privacy & Cookie Policy", eyebrow: "Legal" },
};

export async function generateMetadata() {
  const c = (await getContent(legalSection)).privacy;
  return defineMeta({ ...def, title: c.metaTitle, description: c.metaDescription });
}

export default async function PrivacyPolicyPage() {
  const c = (await getContent(legalSection)).privacy;
  return (
    <>
      <JsonLd data={pageGraph({ ...def, title: c.metaTitle, description: c.metaDescription })} />
      <LegalPage
        crumb="Privacy & Cookies"
        path={def.path}
        title={c.title}
        lead={c.lead}
        updated={c.updated}
        sections={PRIVACY_SECTIONS}
        ctaTitle={c.ctaTitle}
      />
    </>
  );
}
