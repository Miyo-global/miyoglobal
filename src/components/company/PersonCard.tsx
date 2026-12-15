import type { Person } from "@/content/site";

/** Leader or advisor card: initials disc, name, role, bio. No photos. */
export function PersonCard({ person }: { person: Person }) {
  const lead = person.group === "leadership";
  return (
    <article className={`h-full p-8 rounded-lg border border-outline-variant flex flex-col gap-4 ${lead ? "bg-surface-container-low" : "bg-surface"}`}>
      <div
        aria-hidden="true"
        className={`w-12 h-12 rounded-full flex items-center justify-center font-headline text-title-md ${lead ? "bg-primary text-on-primary" : "bg-accent-container text-on-accent-container"}`}
      >
        {person.initials}
      </div>
      <div>
        <h3 className="font-headline text-title-lg text-on-surface">{person.name}</h3>
        <p className="font-label text-label-md text-on-surface-variant">{person.role}</p>
      </div>
      <p className="font-body text-body-sm text-on-surface-variant">{person.bio}</p>
    </article>
  );
}
