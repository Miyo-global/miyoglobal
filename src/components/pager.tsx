import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

const btn =
  "inline-flex items-center gap-1 px-5 py-2.5 rounded-DEFAULT bg-surface border border-outline-variant text-on-surface font-label text-label-lg hover:border-primary transition-colors duration-state-change";

export function Pager({ page, pages, base }: { page: number; pages: number; base: string }) {
  if (pages <= 1) return null;
  const href = (n: number) => (n === 1 ? base : `${base}/page/${n}`);
  return (
    <nav className="b-pager grid grid-cols-[1fr_auto_1fr] items-center gap-4 mt-10 pt-6 border-t border-outline-variant" aria-label="Pagination">
      {page > 1 ? (
        <Link className={`${btn} justify-self-start`} href={href(page - 1)} rel="prev">
          <Icon name="arrow_back" className="size-5" />
          Newer
        </Link>
      ) : (
        <span />
      )}
      <span className="font-body text-body-sm text-on-surface-variant" aria-current="page">
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Link className={`${btn} justify-self-end`} href={href(page + 1)} rel="next">
          Older
          <Icon name="arrow_forward" className="size-5" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
