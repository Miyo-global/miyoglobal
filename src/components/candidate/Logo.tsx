import Image from "next/image";
import Link from "next/link";

/** Logo link used by the focused Stitch headers (apply, candidate login and portal). */
export function Logo({ href = "/", label }: { href?: string; label?: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2.5 shrink-0"
      aria-label={label ? `MIYO Global ${label}` : "MIYO Global, home"}
    >
      <Image
        src="/images/logo-web.png"
        alt="MIYO Global"
        width={74}
        height={40}
        priority
        className="h-8 w-auto"
      />
      {label && (
        <span className="font-headline text-title-md text-on-surface">
          {label}
        </span>
      )}
    </Link>
  );
}
