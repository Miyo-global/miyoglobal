import type { ReactNode } from "react";

/** Mono uppercase label. `index` prints a numbered section label ("01"). */
export function Eyebrow({ children, index, as: Tag = "p", className }: { children: ReactNode; index?: string; as?: "p" | "span" | "div"; className?: string }) {
  return (
    <Tag className={`eyebrow mono${className ? ` ${className}` : ""}`}>
      {index && <span className="eyebrow-index">{index}</span>}
      <span>{children}</span>
    </Tag>
  );
}
