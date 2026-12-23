import type { RequirementContent } from "@/server/db/recruit-schema";
import { Facts } from "./ui";

const List = ({ title, items }: { title: string; items: string[] }) =>
  items.length ? (
    <div>
      <h3 className="font-label text-label-md text-on-surface-variant">{title}</h3>
      <ul className="mt-1 list-disc pl-5 font-body text-body-md text-on-surface">{items.map((x) => <li key={x}>{x}</li>)}</ul>
    </div>
  ) : null;

export function Brief({ c }: { c: RequirementContent }) {
  return (
    <div className="flex flex-col gap-6">
      <Facts items={[["Openings", c.openings], ["Location", c.location], ["Work mode", c.workMode], ["Employment type", c.employmentType], ["Experience", c.experience], ["Budget", c.budget], ["Start by", c.startBy]]} />
      {c.description && <p className="max-w-prose whitespace-pre-line break-words font-body text-body-md text-on-surface">{c.description}</p>}
      <List title="Must have" items={c.mustHave} />
      <List title="Nice to have" items={c.niceToHave} />
    </div>
  );
}
