import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { ButtonLink, CtaSlab, Eyebrow, PageHero, RoleTable, RouteArc, SectionHeader } from "@/components/ui";
import { COMPLIANCE_INDIA, CONTACT_EMAIL, INDIA_HUBS, OFFICES, PRIME_LEARNING_URL, type Office } from "@/content/site";
import { defineMeta, pageGraph, type PageDef } from "@/lib/meta";
import type { CitySlug } from "@/lib/jobs";
import { SITE_URL } from "@/lib/seo";
import { getBoard } from "@/server/job-board";
import "@/styles/pages/company.css";

type LocationCopy = {
  title: string;
  description: string;
  headline: [string, string];
  lead: string;
  /** Cities whose roles this office's page lists. */
  cities: CitySlug[];
  regionLabel: string;
};

const INDIA_CITIES: CitySlug[] = ["hyderabad", "bengaluru", "pune", "mumbai", "chennai", "noida", "kolkata", "pan-india"];

export const LOCATIONS: Record<Office["slug"], LocationCopy> = {
  hyderabad: {
    title: "Hyderabad Office: Operations HQ, India | MIYO Global",
    description: "MIYO Global's operations HQ at Trendz Trinity, Madhapur, Hyderabad, with delivery across Bangalore, Pune, Noida and Chennai. Address, coverage and open roles.",
    headline: ["Hyderabad, ", "our operations HQ"],
    lead: "Our India operations run from Hyderabad, with delivery across Bangalore, Pune, Noida, and Chennai.",
    cities: INDIA_CITIES,
    regionLabel: "India",
  },
  "ras-al-khaimah": {
    title: "Ras Al Khaimah Office: UAE Delivery Hub | MIYO Global",
    description: "MIYO Global's UAE office at the RAK DAO Business Centre, Ras Al Khaimah, operated by Prime Assets Education & Training Ltd. Address, coverage and open roles.",
    headline: ["Ras Al Khaimah, ", "our UAE hub"],
    lead: "Our UAE office sits in the RAK DAO Business Centre, Ras Al Khaimah, and serves as the delivery hub for MIYO Global and Prime Learning.",
    cities: ["ras-al-khaimah", "dubai"],
    regionLabel: "UAE",
  },
};

export const locationDef = (o: Office): PageDef => ({
  path: `/locations/${o.slug}`,
  title: LOCATIONS[o.slug].title,
  description: LOCATIONS[o.slug].description,
  crumbs: [
    { name: "Locations", href: "/locations" },
    { name: o.city, href: `/locations/${o.slug}` },
  ],
  og: { title: `${o.city} office`, eyebrow: "Locations" },
});

export const locationMeta = (o: Office) => defineMeta(locationDef(o));

export const placeNode = (o: Office) => ({
  "@type": "Place",
  "@id": `${SITE_URL}/locations/${o.slug}#place`,
  name: o.slug === "hyderabad" ? "MIYO Global, Hyderabad (Operations HQ)" : `${o.entity.split(",")[0]}, Ras Al Khaimah`,
  url: `${SITE_URL}/locations/${o.slug}`,
  address: {
    "@type": "PostalAddress",
    streetAddress: o.street,
    addressLocality: o.locality,
    ...(o.regionName ? { addressRegion: o.regionName } : {}),
    ...(o.postalCode ? { postalCode: o.postalCode } : {}),
    addressCountry: o.countryCode,
  },
  containedInPlace: { "@type": "Country", name: o.country },
});

const ROLE_LIMIT = 8;

export async function LocationPage({ office: o }: { office: Office }) {
  const def = locationDef(o);
  const copy = LOCATIONS[o.slug];
  const other = OFFICES.find((x) => x.slug !== o.slug)!;
  const { jobs } = await getBoard();
  const regional = jobs.filter((j) => j.cities.some((c) => copy.cities.includes(c)));
  const shown = regional.slice(0, ROLE_LIMIT);
  const isHyd = o.slug === "hyderabad";

  return (
    <>
      <JsonLd data={pageGraph(def, [placeNode(o)])} />
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, ...def.crumbs!]}
        eyebrow={`Locations · ${o.region}`}
        title={
          <>
            {copy.headline[0]}
            <em>{copy.headline[1]}</em>
          </>
        }
        lead={copy.lead}
        aside={<RouteArc highlight={o.slug} />}
      />

      <section className="section" aria-labelledby="co-address">
        <div className="wrap grid split-4-8">
          <div>
            <Eyebrow index="01">The office</Eyebrow>
            <h2 id="co-address" className="h2">
              Address and entity
            </h2>
          </div>
          <dl className="co-facts">
            <div>
              <dt className="mono">Address</dt>
              <dd>
                <address className="co-address">{o.address}</address>
              </dd>
            </div>
            <div>
              <dt className="mono">Entity</dt>
              <dd>{o.entity}</dd>
            </div>
            <div>
              <dt className="mono">Country</dt>
              <dd>{o.country}</dd>
            </div>
            <div>
              <dt className="mono">Contact</dt>
              <dd>
                <a className="link" href={`mailto:${CONTACT_EMAIL}`}>
                  {CONTACT_EMAIL}
                </a>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="section rule-top" aria-labelledby="co-covers">
        <div className="wrap grid split-4-8">
          <div>
            <Eyebrow index="02">Coverage</Eyebrow>
            <h2 id="co-covers" className="h2">
              What this office covers
            </h2>
          </div>
          <div className="stack-lg">
            <p className="lead">{o.covers}</p>
            {isHyd ? (
              <>
                <div>
                  <p className="mono co-label">India tech hubs</p>
                  <ol className="co-hubs">
                    {INDIA_HUBS.map((h, i) => (
                      <li key={h}>
                        <span className="mono">{String(i + 1).padStart(2, "0")}</span>
                        <span className="h4">{h}</span>
                        <span className="small muted">{i === 0 ? "Operations HQ" : "Delivery"}</span>
                      </li>
                    ))}
                  </ol>
                </div>
                <div>
                  <p className="mono co-label">Local compliance</p>
                  <ul className="co-inline">
                    {COMPLIANCE_INDIA.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
              </>
            ) : (
              <p>
                Prime Assets Education &amp; Training Ltd. operates as Prime Learning, which delivers corporate training across India, the UAE, and global markets.{" "}
                <a className="link" href={PRIME_LEARNING_URL} target="_blank" rel="noopener">
                  Visit Prime Learning
                </a>
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="section rule-top" aria-labelledby="co-loc-jobs">
        <div className="wrap">
          <SectionHeader index="03" eyebrow="Open roles" id="co-loc-jobs" title={`Open roles in ${copy.regionLabel === "India" ? "India" : "the UAE"}`} link={{ href: "/jobs", label: "Search all jobs" }} split />
          {shown.length > 0 ? (
            <>
              <RoleTable jobs={shown} caption={`Open roles in ${copy.regionLabel}`} />
              {regional.length > shown.length && (
                <p className="small muted co-gap">
                  Showing {shown.length} of {regional.length}.{" "}
                  <Link className="link" href="/jobs">
                    Search every role
                  </Link>
                </p>
              )}
            </>
          ) : (
            <div className="co-empty">
              <p>No roles in {copy.regionLabel === "India" ? "India" : "the UAE"} are open right now.</p>
              <p className="muted">
                <Link className="link" href="/candidates/register">
                  Register your CV
                </Link>{" "}
                and we will contact you when a matching role opens.
              </p>
            </div>
          )}
        </div>
      </section>

      <nav className="section-tight rule-top" aria-label="Our other office">
        <div className="wrap co-others">
          <p className="mono co-others-label">Our other office</p>
          <ButtonLink href={`/locations/${other.slug}`} variant="ghost">
            {other.city}, {other.country}
          </ButtonLink>
        </div>
      </nav>

      <CtaSlab
        title={`Talk to the ${o.city} team`}
        text={`Write to ${CONTACT_EMAIL} or send a brief. We come back with a plan and ramp-up timelines, fast.`}
        primary={{ href: "/contact", label: "Contact us" }}
        secondary={{ href: "/employers/request-talent", label: "Request talent" }}
      />
    </>
  );
}
