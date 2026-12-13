"use client";

import { useId, useRef, useState } from "react";

/**
 * Chips with typeahead, like the skills box on Naukri or LinkedIn: pick a
 * suggestion or type your own and press Enter or comma. Posts one
 * comma-separated hidden field.
 */
export function TagInput({
  name,
  id,
  defaultValue,
  suggestions,
  max,
  maxLength = 50,
  placeholder,
  invalid,
  describedBy,
  onChange,
}: {
  name: string;
  id: string;
  defaultValue: string[];
  suggestions: string[];
  max: number;
  maxLength?: number;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
  onChange?: (values: string[]) => void;
}) {
  const [values, setValues] = useState(defaultValue);
  const [text, setText] = useState("");
  const listId = useId();
  const ref = useRef<HTMLInputElement>(null);

  const commit = (next: string[]) => {
    setValues(next);
    onChange?.(next);
  };
  const add = (raw: string) => {
    const t = raw
      .replace(/,/g, " ")
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, maxLength);
    setText("");
    if (!t || values.length >= max) return;
    const known =
      suggestions.find((s) => s.toLowerCase() === t.toLowerCase()) ?? t;
    if (values.some((v) => v.toLowerCase() === known.toLowerCase())) return;
    commit([...values, known]);
  };
  const remove = (i: number) => commit(values.filter((_, j) => j !== i));
  const full = values.length >= max;

  return (
    <div
      onClick={() => ref.current?.focus()}
      className={`flex flex-wrap items-center gap-2 px-2.5 py-2 min-h-[44px] rounded-DEFAULT bg-surface border text-body-sm cursor-text focus-within:ring-2 focus-within:ring-primary/30 ${invalid ? "border-error" : "border-outline-variant"}`}
    >
      <input type="hidden" name={name} value={values.join(", ")} />
      {values.map((v, i) => (
        <span
          key={v}
          className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-md"
        >
          {v}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              remove(i);
            }}
            aria-label={`Remove ${v}`}
            className="w-5 h-5 inline-flex items-center justify-center rounded-full hover:bg-black/10"
          >
            ×
          </button>
        </span>
      ))}
      <input
        ref={ref}
        id={id}
        list={listId}
        value={text}
        disabled={full}
        maxLength={maxLength}
        placeholder={
          full
            ? `Maximum ${max} reached`
            : values.length
              ? "Add another…"
              : placeholder
        }
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(e) => {
          const t = e.target.value;
          const type = (e.nativeEvent as InputEvent).inputType;
          // Picking from the suggestion list inserts the whole value at once.
          if (
            (!type || type === "insertReplacementText") &&
            suggestions.some((s) => s === t)
          )
            return add(t);
          if (t.includes(",")) return add(t);
          setText(t);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add(text);
          } else if (e.key === "Backspace" && !text && values.length) {
            remove(values.length - 1);
          }
        }}
        onBlur={() => text && add(text)}
        className="flex-1 min-w-[10rem] bg-transparent outline-none py-1 px-1 text-on-surface disabled:cursor-not-allowed"
      />
      <datalist id={listId}>
        {suggestions
          .filter((s) => !values.includes(s))
          .map((s) => (
            <option key={s} value={s} />
          ))}
      </datalist>
    </div>
  );
}
