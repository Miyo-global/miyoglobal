import Link from "next/link";

/** Stitch breadcrumb: Home / Current page. The JSON-LD BreadcrumbList comes from pageGraph. */
export function Breadcrumb({ current }: { current: string }) {
  return (
    <nav aria-label="Breadcrumb" className="font-body text-body-sm text-on-surface-variant">
      <ol className="flex items-center gap-2">
        <li>
          <Link href="/" className="hover:text-on-surface">
            Home
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        <li>
          <span className="text-on-surface" aria-current="page">
            {current}
          </span>
        </li>
      </ol>
    </nav>
  );
}

export function Eyebrow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <span className={`font-label text-label-sm uppercase text-on-surface-variant ${className}`}>{children}</span>;
}
