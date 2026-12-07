import Image from "next/image";

/** Ready for real client logos supplied with permission. Unused and unrendered by default (CONTENT_NEEDED.md). */
export function LogoStrip({ logos }: { logos: { src: string; alt: string; width: number; height: number }[] }) {
  if (!logos.length) return null;
  return (
    <ul className="logo-strip" role="list">
      {logos.map((l) => (
        <li key={l.src}>
          <Image src={l.src} alt={l.alt} width={l.width} height={l.height} />
        </li>
      ))}
    </ul>
  );
}
