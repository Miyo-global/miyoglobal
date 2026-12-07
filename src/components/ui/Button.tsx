import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "on-navy" | "secondary" | "secondary-on-navy" | "ghost";

const cls = (variant: Variant, extra?: string) => `btn btn-${variant}${extra ? ` ${extra}` : ""}`;

export const Arrow = () => (
  <svg className="btn-arrow" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
    <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

/** Link styled as a button. `ghost` renders as a text link with an arrow. */
export function ButtonLink({ href, variant = "primary", children, className, arrow, ...rest }: { href: string; variant?: Variant; children: ReactNode; className?: string; arrow?: boolean } & Omit<ComponentProps<"a">, "href">) {
  const showArrow = arrow ?? variant === "ghost";
  const external = /^(https?:|mailto:)/.test(href);
  const inner = (
    <>
      <span>{children}</span>
      {showArrow && <Arrow />}
    </>
  );
  if (external || href.startsWith("/referrals")) {
    return (
      <a href={href} className={cls(variant, className)} {...(href.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})} {...rest}>
        {inner}
      </a>
    );
  }
  return (
    <Link href={href} className={cls(variant, className)} {...rest}>
      {inner}
    </Link>
  );
}

export function Button({ variant = "primary", className, children, ...rest }: { variant?: Variant } & ComponentProps<"button">) {
  return (
    <button className={cls(variant, className)} {...rest}>
      {children}
    </button>
  );
}
