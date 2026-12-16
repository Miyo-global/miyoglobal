"use client";

import { useId, useMemo, useRef, useState } from "react";
import type { Role } from "@/components/referrals/types";
import { Icon } from "@/components/ui/Icon";

const NONE = "No specific role: keep my CV for future roles";
const label = (r: Role) => `${r.title} · ${r.location} · ID ${r.ref}`;

/** Every typed word must appear in the role's title, location, sector or ID. */
function matches(r: Role, q: string) {
  const hay = `${r.title} ${r.location} ${r.sectorName} ${r.ref}`.toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
}

/** Searchable role list (ARIA combobox). Picking "No specific role" sends the CV for future roles. */
export function RolePicker({ roles, selected, onSelect, onClear }: { roles: Role[]; selected: Role | null; onSelect: (id: string) => void; onClear: () => void }) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const pickable = useMemo(() => roles.filter((r) => r.pickable), [roles]);
  const results = useMemo(() => (query.trim() ? pickable.filter((r) => matches(r, query)) : pickable), [pickable, query]);
  // Option 0 is always "No specific role"; roles follow.
  const count = results.length + 1;
  const optionId = (i: number) => `${id}-opt-${i}`;

  const show = (i: number) => {
    setActive(i);
    requestAnimationFrame(() => document.getElementById(optionId(i))?.scrollIntoView({ block: "nearest" }));
  };
  const openList = () => {
    if (open) return;
    setQuery("");
    setOpen(true);
    const at = selected ? pickable.findIndex((r) => r.id === selected.id) + 1 : 0;
    show(Math.max(0, at));
  };
  const close = () => {
    setOpen(false);
    setQuery("");
  };
  const choose = (i: number) => {
    if (i === 0) onClear();
    else onSelect(results[i - 1].id);
    close();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return openList();
      show((active + (e.key === "ArrowDown" ? 1 : count - 1)) % count);
    } else if (e.key === "Enter" && open) {
      e.preventDefault();
      choose(active);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      close();
    } else if (e.key === "Home" && open) {
      e.preventDefault();
      show(0);
    } else if (e.key === "End" && open) {
      e.preventDefault();
      show(count - 1);
    }
  };

  const shown = open ? query : selected ? label(selected) : "";

  return (
    <div className="relative">
      <div className="relative">
        <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-5 text-on-surface-variant" />
        <input
          ref={inputRef}
          id="apply-role"
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open ? optionId(active) : undefined}
          aria-describedby="apply-role-hint"
          autoComplete="off"
          spellCheck={false}
          placeholder={selected ? "" : open ? "Type a title, city or job ID" : NONE}
          value={shown}
          onFocus={openList}
          onClick={openList}
          onBlur={close}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            show(e.target.value.trim() ? 1 : 0);
          }}
          onKeyDown={onKeyDown}
          className={`w-full rounded-DEFAULT bg-surface border pl-11 pr-20 py-2.5 font-body text-body-sm text-on-surface placeholder:text-on-surface ${open ? "placeholder:text-on-surface-variant" : ""} focus:border-primary focus:ring-1 focus:ring-primary ${selected ? "border-primary" : "border-outline-variant"}`}
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center">
          {selected && (
            <button
              type="button"
              aria-label="Clear the role"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onClear();
                inputRef.current?.focus();
              }}
              className="inline-flex items-center justify-center size-9 rounded-DEFAULT text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
            >
              <Icon name="close" className="size-5" />
            </button>
          )}
          <Icon name="keyboard_arrow_down" className={`pointer-events-none size-5 mx-1.5 text-on-surface-variant transition-transform ${open ? "rotate-180" : ""}`} />
        </div>
      </div>
      <p id="apply-role-hint" className="sr-only">
        Type to search open roles by title, city or job ID. Use the arrow keys and Enter to pick one.
      </p>

      {open && (
        <ul
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          aria-label="Open roles"
          className="absolute z-20 mt-1 w-full max-h-80 overflow-y-auto rounded-DEFAULT bg-surface border border-outline-variant shadow-lg py-1"
        >
          {[null, ...results].map((r, i) => {
            const isSel = r ? selected?.id === r.id : !selected;
            return (
              <li
                key={r?.id ?? "none"}
                id={optionId(i)}
                role="option"
                aria-selected={isSel}
                onMouseDown={(e) => e.preventDefault()}
                onMouseMove={() => active !== i && setActive(i)}
                onClick={() => choose(i)}
                className={`flex items-start gap-3 px-3.5 py-2.5 cursor-pointer font-body text-body-sm ${i === active ? "bg-surface-container" : ""} ${i === 0 ? "border-b border-outline-variant" : ""}`}
              >
                <Icon name="check" className={`size-5 shrink-0 text-primary ${isSel ? "" : "invisible"}`} />
                {r ? (
                  <span className="flex flex-col">
                    <span className="text-on-surface font-medium">{r.title}</span>
                    <span className="text-on-surface-variant">
                      {r.location} · ID {r.ref}
                    </span>
                  </span>
                ) : (
                  <span className="text-on-surface">{NONE}</span>
                )}
              </li>
            );
          })}
          {query.trim() && !results.length && (
            <li role="presentation" className="px-3.5 py-3 font-body text-body-sm text-on-surface-variant">
              No open roles match “{query.trim()}”. Pick “No specific role” to send your CV for future roles.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
