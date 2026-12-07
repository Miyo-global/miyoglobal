import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import SiteLayout, { metadata as siteMetadata } from "./(site)/layout";

export const metadata: Metadata = {
  ...siteMetadata,
  title: { absolute: "Page not found | MIYO Global" },
  description: "Page not found.",
  robots: { index: false, follow: false },
};

const DOORS = [
  { href: "/staffing-solutions", label: "Staffing Solutions", text: "Specialists, GCC build-outs and executive search." },
  { href: "/digital-solutions", label: "Digital Solutions", text: "AI data, localization, trust and safety, training." },
  { href: "/referrals", label: "Referrals", text: "Open mandates and the ₹15,000 referral reward." },
] as const;

/** Any URL no route matches (and unknown blog URLs, rewritten here by src/proxy.ts) gets this page with a 404 status. */
export default function NotFound() {
  return (
    <SiteLayout>
      <section className="bg-surface py-section-lg">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col gap-6">
          <span className="font-label text-label-sm uppercase text-on-surface-variant">Error 404</span>
          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface max-w-3xl text-balance">Page not found</h1>
          <p className="font-body text-body-lg text-on-surface-variant max-w-2xl">The page you were looking for does not exist or has moved. These are good places to start.</p>
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
            {DOORS.map((d) => (
              <li key={d.href}>
                <Link href={d.href} className="h-full flex flex-col gap-2 p-6 rounded-lg bg-surface border border-outline-variant hover:border-outline transition-colors duration-state-change">
                  <span className="font-headline text-title-lg text-on-surface flex items-center justify-between gap-2">
                    {d.label}
                    <Icon name="arrow_forward" className="size-5" />
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">{d.text}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/" className="inline-flex items-center px-6 py-3 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90">Go to the home page</Link>
            <Link href="/contact" className="inline-flex items-center px-6 py-3 rounded-DEFAULT bg-surface text-on-surface border border-outline-variant font-label text-label-lg hover:bg-surface-container-low">Contact us</Link>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
