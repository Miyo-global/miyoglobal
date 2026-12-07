/** Authored layout copy for the legal pages (the policy text itself lives in each page, verbatim). */
import { CONTACT_EMAIL } from "./site";

export const LEGAL_CTA = {
  title: "Questions about this policy?",
  text: `Write to ${CONTACT_EMAIL} and the team will come back to you, or use the contact page.`,
  primary: { href: `mailto:${CONTACT_EMAIL}`, label: "Email the team" },
  secondary: { href: "/contact", label: "Contact us" },
};
