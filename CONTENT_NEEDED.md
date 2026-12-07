# Content needed

Everything the v2 site is waiting on. Nothing below has been invented: where content is missing the site shows a typographic placeholder, a Sample label, or nothing. Content approver: Manasa.

## 1. Photography (none exists yet)

Real, distinct photographs only. Minimum 2400px wide, colour, no stock.

| Page | Subject | Orientation |
|---|---|---|
| Home hero (optional) | Hyderabad office, team at work | Landscape 16:9 |
| `/locations/hyderabad` | Building exterior and floor | Landscape 3:2 |
| `/locations/ras-al-khaimah` | RAK DAO Business Centre office | Landscape 3:2 |
| `/about` | Leadership group or team at work | Landscape 3:2 |
| `/careers` | People at work, recruiting desk | Landscape 3:2 |
| `/employers/gcc-build-out` | Delivery floor or workshop | Landscape 3:2 |

## 2. Leadership portraits

Prudvidhar Reddy, Sudheer Reddy, Biswajit Sircar, Kalyan Reddy, Sushanth Reddy. Square, at least 1200x1200, plain background. Until then `PersonCard` shows initials.

## 3. Client logos (if any may be shown)

Written permission per logo, SVG preferred. `LogoStrip` is built and not rendered.

## 4. Testimonials, awards, certifications (if any exist)

Exact quote, name, title, company and written permission. `Quote` is built and not rendered.

## 5. Real salary dataset

Role x city quartiles (LQ, median, UQ), source and date. Until then `/insights/salary-guide` stays Sample and noindex. Sample figures live only in `src/content/salary-sample.ts`.

## 6. Posted dates in the jobs sheet

`createdDate` is empty on every row. Fill it (YYYY-MM-DD) so roles can carry `JobPosting` structured data and "Posted" labels. Until then roles sort by reference number and emit no JobPosting.

## 7. Internal openings list

`/careers` ships with a register-interest form only. Supply real internal openings to list them.

## 8. UAE compliance copy

What MIYO can state about UAE employment and visa handling for the Ras Al Khaimah entity.

## 9. RPO and global hiring (EOR) pages: confirm or remove

`/employers/rpo` and `/employers/global-hiring-eor` use capability-level copy derived from the existing models (staff augmentation, managed teams, white-label, BOT), the Source, Vet, Deploy, Manage process and the compliance posture. No country counts, pricing, guarantees or partners. Each page says "Scope confirmed per engagement". If Manasa says remove: delete both route entries in `src/content/employers.ts`, their nav links in `src/components/shell/nav.ts`, and the `STATIC_PAGES` rows in `src/lib/pages.ts`.

## 10. Extra industries (proposed, not published)

BFSI, Telecom, Manufacturing, Energy. Publish only with confirmed roles or case material.

## 11. Copy written during the redesign that needs a read

Drafted from existing facts, in plain language, but not previously on the site:

- Employer pain statements and the engagement ladder "commit / keep" lines (home, `/employers`).
- Executive search confidentiality and method copy.
- Candidate tips (`/candidates/resources`) and careers page copy.
- Hiring brief and register form helper text.

## 12. Privacy policy update

- Section 2 says the only data collected is from the contact form. The site now also takes hiring briefs, applications and CV uploads, and CV registrations. Legal should update the section and the effective date (currently July 2026).
