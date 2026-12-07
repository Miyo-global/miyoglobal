/** Ready for real, approved testimonials. Not rendered anywhere until one is supplied (CONTENT_NEEDED.md). */
export function Quote({ text, name, role }: { text: string; name: string; role: string }) {
  return (
    <figure className="quote">
      <blockquote className="h3">{text}</blockquote>
      <figcaption className="mono">
        {name} · {role}
      </figcaption>
    </figure>
  );
}
