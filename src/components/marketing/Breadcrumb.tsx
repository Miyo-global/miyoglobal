import Link from "next/link";

/** Visible breadcrumb (Home / current page). The BreadcrumbList JSON-LD comes from pageGraph(def). */
export function Breadcrumb({ current }: { current: string }) {
  return (
    <nav aria-label="Breadcrumb" className="font-body text-body-sm text-on-surface-variant">
      <ol className="flex items-center gap-2">
        <li>
          <Link href="/" className="hover:text-on-surface hover:underline">
            Home
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        <li>
          <span aria-current="page" className="text-on-surface">
            {current}
          </span>
        </li>
      </ol>
    </nav>
  );
}
