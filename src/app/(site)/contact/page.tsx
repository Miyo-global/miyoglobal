import { JsonLd } from "@/components/JsonLd";
import { Breadcrumb, Eyebrow } from "@/components/company/Breadcrumb";
import { ContactForm } from "@/components/company/ContactForm";
import { CONTACT_EMAIL, OFFICES } from "@/content/site";
import { defineMeta, pageGraph, type PageDef } from "@/lib/meta";

const def: PageDef = {
  path: "/contact",
  title: "Contact MIYO Global: Send a Hiring Brief or a Question",
  description: "Send MIYO Global a hiring brief or a general question. Email staffing@miyoglobal.com, or find our Hyderabad and Ras Al Khaimah office addresses.",
  crumbs: [{ name: "Contact", href: "/contact" }],
  og: { title: "Tell us what you need", eyebrow: "Contact" },
  type: "ContactPage",
};

export const metadata = defineMeta(def);

export default function ContactPage() {
  return (
    <>
      <JsonLd data={pageGraph(def)} />
      <section className="bg-surface py-section border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 flex flex-col gap-6">
            <Breadcrumb current="Contact" />
            <Eyebrow>Get in touch</Eyebrow>
            <h1 className="font-headline text-display-lg-mobile lg:text-headline-lg text-on-surface text-balance">Let&rsquo;s build your team</h1>
            <p className="font-body text-body-lg text-on-surface-variant">
              Tell us what you need, a role, a pod, a GCC, or a digital programme, and we will come back with a plan and ramp-up timelines.
            </p>

            <div className="flex flex-col gap-6 pt-6 border-t border-outline-variant">
              <div>
                <Eyebrow className="block mb-1">Email</Eyebrow>
                <a href={`mailto:${CONTACT_EMAIL}`} className="font-headline text-title-md text-on-surface underline-offset-4 hover:underline">
                  {CONTACT_EMAIL}
                </a>
                <p className="font-body text-body-sm text-on-surface-variant">For hiring, candidate and general enquiries alike.</p>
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
            <h2 className="font-headline text-headline-sm text-on-surface mb-2">Send an enquiry</h2>
            <p className="font-body text-body-sm text-on-surface-variant mb-6">A general question, or a brief for one role or a whole team. We reply by email.</p>
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}
