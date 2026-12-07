import Link from "next/link";
import { ENTITIES, RECRUITMENT_NOTICE } from "@/content/site";
import { FOOTER_COMPANY, FOOTER_LEGAL } from "./nav";

const ext = "hover:text-on-primary";

export function SiteFooter() {
  return (
    <footer className="bg-primary text-on-primary">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-on-surface-variant">
          <div className="md:col-span-4 flex flex-col gap-4">
            <span className="font-headline text-title-lg text-on-primary">MIYO GLOBAL</span>
            <p className="font-body text-body-sm text-primary-container max-w-sm">
              Enterprise staffing and digital delivery from India and the UAE. GCC build-outs, technology talent, and managed digital services, under your brand.
            </p>
          </div>
          <nav className="md:col-span-3 flex flex-col gap-3" aria-labelledby="ft-company">
            <h2 id="ft-company" className="font-label text-label-sm uppercase text-accent">Company</h2>
            <ul className="flex flex-col gap-2 font-body text-body-sm text-primary-container">
              {FOOTER_COMPANY.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={ext}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav className="md:col-span-2 flex flex-col gap-3" aria-labelledby="ft-legal">
            <h2 id="ft-legal" className="font-label text-label-sm uppercase text-accent">Legal</h2>
            <ul className="flex flex-col gap-2 font-body text-body-sm text-primary-container">
              {FOOTER_LEGAL.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={ext}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="md:col-span-3 flex flex-col gap-3">
            <h2 className="font-label text-label-sm uppercase text-accent">Get in touch</h2>
            <ul className="flex flex-col gap-2 font-body text-body-sm text-primary-container">
              <li><a href="mailto:staffing@miyoglobal.com" className={ext}>staffing@miyoglobal.com</a></li>
              <li><a href="https://primelearning.ae/" target="_blank" rel="noopener noreferrer" className={ext}>Prime Learning</a></li>
              <li><a href="https://primelearning.ae/staffing" target="_blank" rel="noopener noreferrer" className={ext}>PL Staff Augmentation</a></li>
              <li><a href="https://www.linkedin.com/company/prime-learning-ae" target="_blank" rel="noopener noreferrer" className={ext}>LinkedIn</a></li>
              <li className="pt-2">Hyderabad, India</li>
              <li>Ras Al Khaimah, UAE</li>
            </ul>
          </div>
        </div>
        <div className="pt-8 flex flex-col gap-4 font-body text-body-sm text-primary-container">
          <p>Recruitment notice: {RECRUITMENT_NOTICE}</p>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>© {new Date().getFullYear()} MIYO Global. All rights reserved.</span>
            <span>{ENTITIES}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
