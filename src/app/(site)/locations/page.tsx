import { JsonLd } from "@/components/JsonLd";
import { placeNode } from "@/components/company/LocationPage";
import { CtaSlab, Eyebrow, OfficeCard, PageHero, RouteArc } from "@/components/ui";
import { CONTACT_EMAIL, INDIA_HUBS, OFFICES, PROOF } from "@/content/site";
import { defineMeta, pageGraph, type PageDef } from "@/lib/meta";
import "@/styles/pages/company.css";

const def: PageDef = {
  path: "/locations",
  title: "Our Offices: Hyderabad, India and Ras Al Khaimah, UAE",
  description: "MIYO Global delivers from two hubs: the operations HQ in Hyderabad, India, and the UAE office in Ras Al Khaimah. Full addresses, entities and open roles.",
  crumbs: [{ name: "Locations", href: "/locations" }],
  og: { title: "Two hubs, India and the UAE", eyebrow: "Locations" },
  type: "CollectionPage",
};

export const metadata = defineMeta(def);

const regions = PROOF.find((p) => p.label === "Delivery regions")!;

export default function LocationsPage() {
  return (
    <>
      <JsonLd data={pageGraph(def, OFFICES.map(placeNode))} />
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, ...def.crumbs!]}
        eyebrow="Locations"
        title={
          <>
            Two hubs, <em>India and the UAE</em>
          </>
        }
        lead={`Operations run from Hyderabad, with delivery across ${INDIA_HUBS.slice(1, -1).join(", ")}, and ${INDIA_HUBS.at(-1)}. Our UAE office is in Ras Al Khaimah.`}
      />

      <section className="section-tight" aria-labelledby="co-route">
        <div className="wrap grid split-7-5 co-loc-hub">
          <div className="co-loc-arc">
            <h2 id="co-route" className="sr-only">
              The route between our offices
            </h2>
            <RouteArc />
            <div className="co-arc-hubs">
              <p className="mono co-label">India tech hubs</p>
              <ul className="co-inline">
                {INDIA_HUBS.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="co-loc-offices">
            <Eyebrow>
              {regions.value} delivery regions · {INDIA_HUBS.length} India tech hubs
            </Eyebrow>
            {OFFICES.map((o) => (
              <OfficeCard key={o.slug} office={o} />
            ))}
            <p className="small muted co-gap">
              All enquiries go to{" "}
              <a className="link" href={`mailto:${CONTACT_EMAIL}`}>
                {CONTACT_EMAIL}
              </a>
              .
            </p>
          </div>
        </div>
      </section>

      <CtaSlab title="Hiring in India or the UAE?" />
    </>
  );
}
