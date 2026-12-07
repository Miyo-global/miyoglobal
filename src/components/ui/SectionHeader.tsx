import type { ReactNode } from "react";
import { ButtonLink } from "./Button";
import { Eyebrow } from "./Eyebrow";

/** Eyebrow + H2 + lead + optional link, left-aligned on a 5/7 split when `split` is set. */
export function SectionHeader({
  eyebrow,
  index,
  title,
  lead,
  link,
  id,
  level = 2,
  split,
}: {
  eyebrow?: string;
  index?: string;
  title: ReactNode;
  lead?: ReactNode;
  link?: { href: string; label: string };
  id?: string;
  level?: 2 | 3;
  split?: boolean;
}) {
  const H = level === 2 ? "h2" : "h3";
  return (
    <header className={`section-header${split ? " section-header-split" : ""}`}>
      <div>
        {eyebrow && <Eyebrow index={index}>{eyebrow}</Eyebrow>}
        <H id={id} className={level === 2 ? "h2" : "h3"}>
          {title}
        </H>
      </div>
      {(lead || link) && (
        <div className="section-header-aside">
          {lead && <p className="lead">{lead}</p>}
          {link && (
            <ButtonLink href={link.href} variant="ghost">
              {link.label}
            </ButtonLink>
          )}
        </div>
      )}
    </header>
  );
}
