import type { Person } from "@/content/site";

/** Typographic card with initials until real portraits are supplied (CONTENT_NEEDED.md). */
export function PersonCard({ person, compact }: { person: Person; compact?: boolean }) {
  return (
    <article className="person">
      <div className="person-initials" aria-hidden="true">
        {person.initials}
      </div>
      <div>
        <h3 className="h4 person-name">{person.name}</h3>
        <p className="mono person-role">{person.role}</p>
        <p className="person-bio muted">{compact ? `${person.bio.split(". ")[0].replace(/\.$/, "")}.` : person.bio}</p>
      </div>
    </article>
  );
}
