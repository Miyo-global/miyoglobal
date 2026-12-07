import Link from "next/link";
import type { Office } from "@/content/site";
import { Arrow } from "./Button";

export function OfficeCard({ office, link = true, headingLevel = 3 }: { office: Office; link?: boolean; headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <article className="office">
      <p className="mono office-region">{office.region}</p>
      <H className="h3 office-city">{office.city}</H>
      <address className="office-address">{office.address}</address>
      <p className="small muted">{office.entity}</p>
      {link && (
        <Link className="btn btn-ghost" href={`/locations/${office.slug}`}>
          <span>{office.city} office</span>
          <Arrow />
        </Link>
      )}
    </article>
  );
}
