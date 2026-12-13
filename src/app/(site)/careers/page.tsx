import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { JobBoard, type BoardCard } from "@/components/careers/JobBoard";
import { Breadcrumb } from "@/components/marketing/Breadcrumb";
import { SitePhoto } from "@/components/marketing/SitePhoto";
import { CONTAINER, EYEBROW } from "@/components/marketing/styles";
import { Icon, type IconName } from "@/components/ui/Icon";
import { PHOTOS } from "@/content/photos";
import { cityName, postedLabel, sectorName, typeName } from "@/lib/jobs";
import { defineMeta, pageGraph, type PageDef } from "@/lib/meta";
import { getBoard } from "@/server/job-board";

const def: PageDef = {
  path: "/careers",
  title: "Careers & Open Positions | MIYO Global",
  description: "Explore open roles across engineering, finance, AI data operations, and healthcare at MIYO Global across India and the UAE.",
  crumbs: [{ name: "Careers", href: "/careers" }],
  og: { title: "Build enterprise capability across India & the UAE", eyebrow: "Careers" },
  type: "CollectionPage",
};

export const metadata = defineMeta(def);
// The jobs feed itself is cached for 5 minutes (src/server/jobs.ts).
export const dynamic = "force-dynamic";

const BTN = "inline-flex items-center justify-center px-6 py-3 rounded-DEFAULT font-label text-label-lg transition-colors duration-state-change";

const WHY: [IconName, string, string][] = [
  ["verified_user", "100% Statutory Compliance", "Full EPF, ESI, Contract Labour (R&A) Act, and transparent appointment letters from day one."],
  ["hub", "5 India Tech Hubs & UAE", "Roles across Hyderabad, Bengaluru, Pune, Mumbai, Noida, Chennai, and Ras Al Khaimah."],
  ["trending_up", "Direct Enterprise Impact", "Work embedded in global engineering, billing transformation, and AI safety programmes."],
];

export default async function CareersPage() {
  const { jobs } = await getBoard();
  const cards: BoardCard[] = jobs.map((j) => ({
    slug: j.slug,
    ref: j.ref,
    title: j.title,
    posted: j.postedAt ? postedLabel(j.postedAt) : null,
    department: j.department ?? sectorName(j.sector),
    location: j.location,
    cities: j.cities.map((slug) => ({ slug, name: cityName(slug) })),
    type: j.type === "not-stated" ? null : typeName(j.type),
    workMode: j.workMode ?? null,
    experience: j.experience ?? null,
    summary: j.summary,
  }));

  return (
    <>
      <JsonLd data={pageGraph(def)} />

      <section className="bg-surface py-section border-b border-outline-variant">
        <div className={`${CONTAINER} grid grid-cols-1 lg:grid-cols-12 gap-12 items-center`}>
          <div className="lg:col-span-7 flex flex-col gap-5">
            <Breadcrumb current="Careers" />
            <span className={EYEBROW}>Careers at MIYO Global</span>
            <h1 className="font-headline text-display-lg-mobile lg:text-headline-lg text-on-surface text-balance">Build enterprise capability across India &amp; the UAE</h1>
            <p className="font-body text-body-lg text-on-surface-variant max-w-prose">
              Join specialist engineering, finance, clinical AI, and delivery teams operating inside global capability centres and managed digital programmes.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a href="#open-positions" className={`${BTN} bg-primary text-on-primary hover:opacity-90`}>
                Browse open positions
              </a>
              <Link href="/candidate" className={`${BTN} bg-surface text-on-surface border border-outline-variant hover:bg-surface-container-low`}>
                Candidate Portal
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5">
            <SitePhoto src={PHOTOS.staffing.src} alt={PHOTOS.staffing.alt} ratio="4/3" priority />
          </div>
        </div>
      </section>

      <section className="bg-surface-container-low py-12 border-b border-outline-variant">
        <div className={CONTAINER}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {WHY.map(([icon, title, text]) => (
              <div key={title} className="h-full p-6 rounded-lg bg-surface border border-outline-variant flex flex-col gap-2">
                <Icon name={icon} className="size-6 text-primary" />
                <h2 className="font-headline text-title-lg text-on-surface">{title}</h2>
                <p className="font-body text-body-sm text-on-surface-variant">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="open-positions" className="bg-surface py-section border-b border-outline-variant scroll-mt-20">
        <div className={CONTAINER}>
          <JobBoard jobs={cards} />
        </div>
      </section>

      <section className="bg-surface-container-low py-12">
        <div className={CONTAINER}>
          <div className="p-8 rounded-lg bg-primary text-on-primary flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex flex-col gap-2">
              <span className="font-label text-label-sm uppercase text-accent">Employee &amp; partner referrals</span>
              <h2 className="font-headline text-headline-sm text-on-primary">Know someone for an open mandate?</h2>
              <p className="font-body text-body-md text-primary-container">Refer a candidate under our Referral Policy 2026 and earn ₹15,000 when they are hired and onboarded.</p>
            </div>
            <Link href="/referrals" className={`shrink-0 ${BTN} bg-accent text-on-accent hover:opacity-90`}>
              Refer a candidate
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
