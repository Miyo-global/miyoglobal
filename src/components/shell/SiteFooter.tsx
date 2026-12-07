import Image from "next/image";
import Link from "next/link";
import { CONTACT_EMAIL, COOKIE_NOTE, ENTITIES, LINKEDIN_URL, OFFICES, PRIME_LEARNING_STAFFING_URL, PRIME_LEARNING_URL, RECRUITMENT_NOTICE } from "@/content/site";
import { FOOTER } from "./nav";

export function SiteFooter() {
  const [before, after] = RECRUITMENT_NOTICE.split(CONTACT_EMAIL);
  return (
    <footer className="site-footer on-navy">
      <div className="wrap">
        <div className="footer-top">
          <div className="footer-brand">
            <Link href="/" aria-label="MIYO Global, home" className="footer-logo">
              <Image src="/images/logo-web.png" alt="MIYO Global" width={89} height={48} />
            </Link>
            <p className="footer-line">Enterprise staffing and digital delivery from India and the UAE.</p>
            <a className="link link-gold" href={`mailto:${CONTACT_EMAIL}`}>
              {CONTACT_EMAIL}
            </a>
          </div>
          <nav className="footer-cols" aria-label="Footer">
            {FOOTER.map((col) => (
              <div key={col.title}>
                <p className="mono footer-col-title">{col.title}</p>
                <ul role="list">
                  {col.links.map((l) => (
                    <li key={l.href}>{l.href === "/referrals" ? <a href={l.href}>{l.label}</a> : <Link href={l.href}>{l.label}</Link>}</li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="footer-offices">
          {OFFICES.map((o) => (
            <div key={o.slug}>
              <p className="mono footer-col-title">{o.region}</p>
              <address>{o.address}</address>
            </div>
          ))}
          <div>
            <p className="mono footer-col-title">Group</p>
            <ul role="list">
              <li>
                <a href={PRIME_LEARNING_URL} target="_blank" rel="noopener">
                  Prime Learning
                </a>
              </li>
              <li>
                <a href={PRIME_LEARNING_STAFFING_URL} target="_blank" rel="noopener">
                  PL Staff Augmentation
                </a>
              </li>
              <li>
                <a href={LINKEDIN_URL} target="_blank" rel="noopener">
                  LinkedIn
                </a>
              </li>
            </ul>
          </div>
        </div>

        <p className="footer-notice">
          <strong>Recruitment notice:</strong> {before}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          {after}
        </p>

        <div className="footer-bottom small">
          <p>© 2026 MIYO Global. All rights reserved.</p>
          <p>{ENTITIES}</p>
          <p>
            {COOKIE_NOTE} <Link href="/privacy-policy">Privacy &amp; Cookie Policy</Link>.
          </p>
        </div>
      </div>
    </footer>
  );
}
