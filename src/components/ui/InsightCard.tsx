import Link from "next/link";
import { SampleBadge } from "./SampleBadge";

export function InsightCard({ href, title, category, date, minutes, excerpt, sample, headingLevel = 3 }: { href: string; title: string; category?: string; date?: string; minutes?: number; excerpt?: string; sample?: boolean; headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <article className="insight">
      <p className="mono insight-meta">
        {category && <span>{category}</span>}
        {date && <span>{date}</span>}
        {minutes ? <span>{minutes} min read</span> : null}
        {sample && <SampleBadge />}
      </p>
      <H className="h3 insight-title">
        <Link href={href}>{title}</Link>
      </H>
      {excerpt && <p className="muted insight-excerpt">{excerpt}</p>}
    </article>
  );
}
