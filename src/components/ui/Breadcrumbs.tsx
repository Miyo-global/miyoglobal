import Link from "next/link";

export type Crumb = { name: string; href: string };

/** Visible breadcrumb trail. The matching BreadcrumbList JSON-LD comes from pageJsonLd(). */
export function Breadcrumbs({ items, onNavy }: { items: Crumb[]; onNavy?: boolean }) {
  return (
    <nav aria-label="Breadcrumb" className={`crumbs mono${onNavy ? " crumbs-on-navy" : ""}`}>
      <ol role="list">
        {items.map((c, i) => (
          <li key={c.href}>
            {i < items.length - 1 ? <Link href={c.href}>{c.name}</Link> : <span aria-current="page">{c.name}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
