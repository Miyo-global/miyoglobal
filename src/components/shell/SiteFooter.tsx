import Link from "next/link";
import { companySection } from "@/cms/sections";
import { getContent } from "@/server/cms";
import { Logo } from "./Logo";
import { FOOTER } from "./nav";

const stroke = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

/** One footer for every page; the homepage has the same markup. Styles and artwork: public/home/assets/footer. */
export async function SiteFooter() {
  const c = await getContent(companySection);
  return (
    <footer className="ft">
      <div className="ft-scene">
        <div className="ft-stars" aria-hidden="true" />
        <div className="ft-cta">
          <h2>{c.ctaTitle}</h2>
          <p>{c.ctaLine}</p>
          <Link href="/contact" data-event="cta_lets_talk" className="ft-btn">
            {c.ctaButton}
          </Link>
        </div>
        <div className="ft-globe" aria-hidden="true">
          <div className="ft-turn">
            {/* eslint-disable-next-line @next/next/no-img-element -- already sized; shared with the static homepage */}
            <img src="/home/assets/footer/earth.webp" srcSet="/home/assets/footer/earth-small.webp 1200w, /home/assets/footer/earth.webp 2400w" sizes="max(116vw, 50rem)" alt="" width={2400} height={1350} loading="lazy" decoding="async" />
            <svg viewBox="0 0 1400 788">
              <path className="ft-arc" pathLength="1" d="M496 394C610 262 850 300 945 517" />
            </svg>
            <span className="ft-city is-rak">Ras Al Khaimah</span>
            <span className="ft-city is-hyd">Hyderabad</span>
          </div>
        </div>
      </div>
      <div className="ft-in">
        <div className="ft-top">
          <div className="ft-brand">
            <Logo />
            <p>{c.footerBlurb}</p>
            <div className="ft-social">
              <a href="https://www.linkedin.com/company/miyo-global" target="_blank" rel="noopener noreferrer" aria-label="MIYO Global on LinkedIn (opens in a new tab)">
                <svg {...stroke}>
                  <path d="M6.5 9.5V18M6.5 6v.01M10.5 18V9.5M10.5 13.2c0-2.2 1.4-3.7 3.4-3.7S17.5 11 17.5 13V18" />
                  <rect x="2" y="2" width="20" height="20" rx="4" />
                </svg>
              </a>
              <a href={`mailto:${c.contactEmail}`} aria-label="Email MIYO Global">
                <svg {...stroke}>
                  <path d="M3 5.5h18v13H3zM3.5 6l8.5 7 8.5-7" />
                </svg>
              </a>
            </div>
          </div>
          <nav aria-label="Footer" className="ft-cols">
            {FOOTER.map((col) => (
              <div key={col.title}>
                <h2>{col.title}</h2>
                <ul>
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link href={l.href}>{l.label}</Link>
                    </li>
                  ))}
                  {col.title === "Company" && (
                    <>
                      <li>
                        <a href={c.primeLearningUrl} target="_blank" rel="noopener noreferrer">Prime Learning</a>
                      </li>
                      <li>
                        <a href={c.primeLearningStaffingUrl} target="_blank" rel="noopener noreferrer">PL Staff Augmentation</a>
                      </li>
                    </>
                  )}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="ft-places">
          <p>
            <strong>India</strong>Trendz Trinity, Madhapur, Hyderabad 500081
          </p>
          <p>
            <strong>UAE</strong>RAK DAO Business Centre, Ras Al Khaimah
          </p>
          <p>
            <strong>Email</strong>
            <a href={`mailto:${c.contactEmail}`}>{c.contactEmail}</a>
          </p>
        </div>
        <div className="ft-base">
          <p>Recruitment notice: {c.recruitmentNotice}</p>
          <span>© {new Date().getFullYear()} MIYO Global. All rights reserved.</span>
          <span>{c.entities}</span>
        </div>
      </div>
    </footer>
  );
}
