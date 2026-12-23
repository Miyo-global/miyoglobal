import Link from "next/link";
import { companySection } from "@/cms/sections";
import { getContent } from "@/server/cms";
import { Logo } from "./Logo";
import { FOOTER_COMPANY, FOOTER_LEGAL, FOOTER_NEXT } from "./nav";

const link = "inline-flex min-h-8 items-center text-on-primary/75 underline-offset-4 hover:text-on-primary hover:underline";
const head = "font-label text-[14px] font-medium uppercase tracking-[0.06em] text-on-primary/70";

/** The homepage's footer, with the links the inner pages need. */
export async function SiteFooter() {
  const c = await getContent(companySection);
  return (
    <footer className="rounded-t-lg bg-primary text-on-primary">
      <div className="mx-auto max-w-7xl px-5 pb-8 pt-10 xl:px-10">
        <div className="grid border-y border-on-primary/15 lg:grid-cols-2">
          <div className="flex flex-col justify-center gap-4 py-10 lg:border-r lg:border-on-primary/15 lg:pr-10">
            <p className="font-headline text-headline-lg-mobile text-on-primary lg:text-headline-lg">One team across India and the UAE</p>
            <p className="max-w-md font-body text-body-md text-on-primary/75">{c.footerBlurb}</p>
          </div>
          <nav aria-label="Where to next" className="pb-10 lg:py-10 lg:pl-3">
            <p className={head}>Where to next</p>
            <ul className="mt-5 border-t border-on-primary/15">
              {FOOTER_NEXT.map((n) => (
                <li key={n.href} className="border-b border-on-primary/15">
                  <Link href={n.href} className="group flex min-h-13 items-center gap-6 py-2">
                    <span className="w-20 shrink-0 font-headline text-title-lg">{n.label}</span>
                    <span className="flex-1 font-body text-body-md text-on-primary/75">{n.text}</span>
                    <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full border border-on-primary/40 transition-colors duration-300 group-hover:bg-on-primary group-hover:text-primary">
                      <svg width="12" height="8" viewBox="0 0 12 8" fill="none">
                        <path d="M0 4H12M8 8C9 6.2 10.3 4.7 12 4C10.3 3.3 9 1.8 8 0" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="grid gap-10 py-10 md:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
          <Logo className="h-auto w-full max-w-90 self-start text-on-primary" />
          <nav aria-labelledby="ft-company" className="flex flex-col gap-3">
            <h2 id="ft-company" className={head}>Company</h2>
            <ul className="flex flex-col font-body text-body-sm">
              {FOOTER_COMPANY.map((l) => <li key={l.href}><Link href={l.href} className={link}>{l.label}</Link></li>)}
            </ul>
          </nav>
          <nav aria-labelledby="ft-legal" className="flex flex-col gap-3">
            <h2 id="ft-legal" className={head}>Legal</h2>
            <ul className="flex flex-col font-body text-body-sm">
              {FOOTER_LEGAL.map((l) => <li key={l.href}><Link href={l.href} className={link}>{l.label}</Link></li>)}
            </ul>
          </nav>
          <div className="flex min-w-0 flex-col gap-3">
            <h2 className={head}>Contact</h2>
            <ul className="flex flex-col font-body text-body-sm">
              <li><a href={`mailto:${c.contactEmail}`} className={`${link} break-all`}>{c.contactEmail}</a></li>
              <li><a href={c.primeLearningUrl} target="_blank" rel="noopener noreferrer" className={link}>Prime Learning</a></li>
              <li><a href={c.primeLearningStaffingUrl} target="_blank" rel="noopener noreferrer" className={link}>PL Staff Augmentation</a></li>
              <li><a href="https://www.linkedin.com/company/prime-learning-ae" target="_blank" rel="noopener noreferrer" className={link}>LinkedIn</a></li>
              <li className="pt-2 text-on-primary/75">Hyderabad, India</li>
              <li className="text-on-primary/75">Ras Al Khaimah, UAE</li>
            </ul>
          </div>
        </div>
        <div className="flex flex-col gap-3 border-t border-on-primary/15 pt-6 font-body text-body-sm text-on-primary/75">
          <p>Recruitment notice: {c.recruitmentNotice}</p>
          <div className="flex flex-col justify-between gap-2 sm:flex-row">
            <span>© {new Date().getFullYear()} MIYO Global. All rights reserved.</span>
            <span>{c.entities}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
