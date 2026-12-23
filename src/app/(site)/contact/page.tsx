import { JsonLd } from "@/components/JsonLd";
import { Breadcrumb, Eyebrow } from "@/components/company/Breadcrumb";
import { ContactForm } from "@/components/company/ContactForm";
import { companySection, contactSection, officesSection } from "@/cms/sections";
import { cmsMeta, pageGraph, type PageDef } from "@/lib/meta";
import { getContent } from "@/server/cms";

const def: PageDef = {
  path: "/contact",
  title: "Contact MIYO Global: Send a Hiring Brief or a Question",
  description: "Send MIYO Global a hiring brief or a general question. Email staffing@miyoglobal.com, or find our Hyderabad and Ras Al Khaimah office addresses.",
  crumbs: [{ name: "Contact", href: "/contact" }],
  og: { title: "Tell us what you need", eyebrow: "Contact" },
  type: "ContactPage",
};

export async function generateMetadata() {
  return cmsMeta(def, (await getContent(contactSection)).seo);
}

export default async function ContactPage() {
  const [c, { contactEmail: CONTACT_EMAIL }, { offices: OFFICES }] = await Promise.all([getContent(contactSection), getContent(companySection), getContent(officesSection)]);
  return (
    <>
      <JsonLd data={pageGraph({ ...def, title: c.seo.title, description: c.seo.description })} />
      <section className="bg-surface py-section border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-5 xl:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 flex flex-col gap-6">
            <Breadcrumb current="Contact" />
            <Eyebrow>{c.hero.eyebrow}</Eyebrow>
            <h1 className="font-headline text-display-lg-mobile lg:text-headline-lg text-on-surface text-balance">{c.hero.title}</h1>
            <p className="font-body text-body-lg text-on-surface-variant">{c.hero.lead}</p>

            <div className="flex flex-col gap-6 pt-6 border-t border-outline-variant">
              <div>
                <Eyebrow className="block mb-1">Email</Eyebrow>
                <a href={`mailto:${CONTACT_EMAIL}`} className="font-headline text-title-md text-on-surface underline-offset-4 hover:underline">
                  {CONTACT_EMAIL}
                </a>
                <p className="font-body text-body-sm text-on-surface-variant">{c.emailNote}</p>
              </div>
              {OFFICES.map((o) => (
                <div key={o.slug}>
                  <Eyebrow className="block mb-1">{o.region}</Eyebrow>
                  <p className="font-headline text-title-md text-on-surface">{o.city}</p>
                  <address className="not-italic font-body text-body-sm text-on-surface-variant">{o.address}</address>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 rounded-lg bg-surface-container-low border border-outline-variant">
            <h2 className="font-headline text-headline-sm text-on-surface mb-2">{c.formTitle}</h2>
            <p className="font-body text-body-sm text-on-surface-variant mb-6">{c.formLead}</p>
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}
