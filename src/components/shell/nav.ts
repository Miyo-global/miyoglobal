/** The site's pages, in menu order (Stitch IA). Footer columns reuse the same entries. */
export const NAV = [
  { href: "/", label: "Home" },
  { href: "/staffing-solutions", label: "Staffing Solutions" },
  { href: "/digital-solutions", label: "Digital Solutions" },
  { href: "/case-studies", label: "Case Studies" },
  { href: "/apply", label: "Apply" },
  { href: "/referrals", label: "Referrals" },
  { href: "/about", label: "About" },
  { href: "/blog", label: "Blog" },
] as const;

/** Staging with the candidate portal on: the newer Stitch careers nav (Careers replaces Case Studies and Apply; Candidate Login is a header button). */
export const NAV_PORTAL = [
  { href: "/", label: "Home" },
  { href: "/staffing-solutions", label: "Staffing Solutions" },
  { href: "/digital-solutions", label: "Digital Solutions" },
  { href: "/careers", label: "Careers" },
  { href: "/referrals", label: "Referrals" },
  { href: "/about", label: "About" },
  { href: "/blog", label: "Blog" },
] as const;

export const FOOTER_COMPANY = [
  { href: "/staffing-solutions", label: "Staffing Solutions" },
  { href: "/digital-solutions", label: "Digital Solutions" },
  { href: "/case-studies", label: "Case studies" },
  { href: "/apply", label: "Apply for a role" },
  { href: "/referrals", label: "Referrals" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About us" },
  { href: "/contact", label: "Contact" },
] as const;

export const FOOTER_LEGAL = [
  { href: "/editorial-policy", label: "Editorial policy" },
  { href: "/privacy-policy", label: "Privacy & Cookies" },
  { href: "/terms", label: "Terms" },
  { href: "/disclosure", label: "Disclosure" },
] as const;

export const isActive = (href: string, path: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));
