/**
 * Field model for the site CMS. A section (see sections.ts) describes its editable copy as a list of fields; the same
 * description drives the Studio form, validation on save, and the safe merge of stored values over the code defaults.
 * Client-safe: no server imports.
 */
import { z } from "zod";

type Base = { key: string; label: string; help?: string };

export type TextField = Base & { type: "text" | "textarea"; optional?: boolean; max?: number };
export type LinkField = Base & { type: "url" | "email"; optional?: boolean };
export type NumberField = Base & { type: "number"; min?: number; max?: number; integer?: boolean };
/** A list of short strings, edited one per line. */
export type ListField = Base & { type: "list"; min?: number; max?: number; itemMax?: number };
/** A nested object with its own fields. */
export type GroupField = Base & { type: "group"; fields: Field[] };
/**
 * A repeatable list of objects. `fixed` keeps the count and order of the defaults (items other code relies on, such as the
 * two offices); otherwise editors can add, remove and reorder. `itemDefaults` holds keys the editor never shows.
 */
export type ItemsField = Base & {
  type: "items";
  fields: Field[];
  titleKey: string;
  itemLabel?: string;
  fixed?: boolean;
  min?: number;
  max?: number;
  itemDefaults?: Record<string, unknown>;
};
/** An image from the Studio media library. null = the built-in photo shipped with the site. */
export type ImageField = Base & { type: "image" };

export type Field = TextField | LinkField | NumberField | ListField | GroupField | ItemsField | ImageField;

export type CmsImage = { url: string; alt: string; width: number; height: number };

export type Values = Record<string, unknown>;

const DEFAULT_MAX = { text: 300, textarea: 4000 } as const;

const link = z
  .string()
  .trim()
  .max(500)
  .refine((v) => /^(https:\/\/|http:\/\/|mailto:|tel:|\/(?!\/))/.test(v), "Use a full https:// link, a mailto: link, or a site path starting with /");

const imageSchema = z.object({
  url: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v.startsWith("/") || v.startsWith("https://"), "Pick an image from the media library"),
  alt: z.string().trim().min(1, "Images need alt text").max(300),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

export function fieldSchema(f: Field): z.ZodType {
  switch (f.type) {
    case "text":
    case "textarea": {
      const s = z.string().trim().max(f.max ?? DEFAULT_MAX[f.type], `${f.label}: keep it under ${f.max ?? DEFAULT_MAX[f.type]} characters`);
      return f.optional ? s : s.min(1, `${f.label} can't be empty`);
    }
    case "url":
      return f.optional ? z.union([z.literal(""), link]) : link;
    case "email": {
      const s = z.string().trim().pipe(z.email(`${f.label}: enter a valid email address`));
      return f.optional ? z.union([z.literal(""), s]) : s;
    }
    case "number": {
      let s = f.integer ? z.number().int() : z.number();
      s = s.refine(Number.isFinite, `${f.label} must be a number`) as typeof s;
      if (f.min !== undefined) s = s.min(f.min);
      if (f.max !== undefined) s = s.max(f.max);
      return s;
    }
    case "list":
      return z
        .array(z.string().trim().min(1).max(f.itemMax ?? 200))
        .min(f.min ?? 0, `${f.label}: add at least ${f.min ?? 0}`)
        .max(f.max ?? 50, `${f.label}: at most ${f.max ?? 50} entries`);
    case "group":
      return objectSchema(f.fields);
    case "items":
      return z
        .array(objectSchema(f.fields))
        .min(f.min ?? 0, `${f.label}: add at least ${f.min ?? 0}`)
        .max(f.max ?? 40, `${f.label}: at most ${f.max ?? 40} entries`);
    case "image":
      return imageSchema.nullable();
  }
}

/** Object schema for a field list. Unknown keys pass through, so hidden item keys (ids, map positions) survive a save. */
export function objectSchema(fields: Field[]) {
  return z.looseObject(Object.fromEntries(fields.map((f) => [f.key, fieldSchema(f)])));
}

const isObj = (v: unknown): v is Values => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Stored value for one field, or the default when the stored value is missing or no longer valid (a field changed type
 * after content was saved). Never throws: the public site always renders.
 */
export function coerce(f: Field, value: unknown, fallback: unknown): unknown {
  if (value === undefined) return fallback;
  if (f.type === "group") return isObj(value) ? coerceObject(f.fields, value, isObj(fallback) ? fallback : {}) : fallback;
  if (f.type === "items") {
    if (!Array.isArray(value)) return fallback;
    const defaults = Array.isArray(fallback) ? fallback : [];
    if (f.fixed) return defaults.map((d, i) => coerceObject(f.fields, isObj(value[i]) ? value[i] : {}, isObj(d) ? d : {}));
    const schema = objectSchema(f.fields);
    const items = value.filter(isObj).map((v) => ({ ...f.itemDefaults, ...v })).filter((v) => schema.safeParse(v).success);
    return items.length >= (f.min ?? 0) ? items : fallback;
  }
  const parsed = fieldSchema(f).safeParse(value);
  return parsed.success ? parsed.data : fallback;
}

export function coerceObject(fields: Field[], value: Values, defaults: Values): Values {
  const out: Values = { ...defaults };
  for (const f of fields) out[f.key] = coerce(f, value[f.key], defaults[f.key]);
  return out;
}

export type Issue = { path: string; message: string };

/** Strict validation for a save from Studio. Also enforces that fixed lists keep their length. */
export function validate(fields: Field[], value: unknown, defaults: Values): { ok: true; value: Values } | { ok: false; issues: Issue[] } {
  const parsed = objectSchema(fields).safeParse(value);
  if (!parsed.success)
    return { ok: false, issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) };
  const issues: Issue[] = [];
  const checkFixed = (fs: Field[], v: Values, d: Values, prefix: string) => {
    for (const f of fs) {
      const path = prefix ? `${prefix}.${f.key}` : f.key;
      if (f.type === "items" && f.fixed && Array.isArray(d[f.key]) && (v[f.key] as unknown[]).length !== (d[f.key] as unknown[]).length)
        issues.push({ path, message: `${f.label} must keep ${(d[f.key] as unknown[]).length} entries` });
      if (f.type === "group" && isObj(v[f.key]) && isObj(d[f.key])) checkFixed(f.fields, v[f.key] as Values, d[f.key] as Values, path);
    }
  };
  checkFixed(fields, parsed.data as Values, defaults, "");
  if (issues.length) return { ok: false, issues };
  // Keep only the section's own keys at the top level.
  const clean = Object.fromEntries(fields.map((f) => [f.key, (parsed.data as Values)[f.key]]));
  return { ok: true, value: clean };
}

/** Collects every image URL in a value tree (used to carry images along when content is promoted). */
export function imageUrls(fields: Field[], value: Values): string[] {
  const out: string[] = [];
  for (const f of fields) {
    const v = value[f.key];
    if (f.type === "image" && isObj(v) && typeof v.url === "string") out.push(v.url);
    if (f.type === "group" && isObj(v)) out.push(...imageUrls(f.fields, v));
    if (f.type === "items" && Array.isArray(v)) for (const item of v) if (isObj(item)) out.push(...imageUrls(f.fields, item));
  }
  return out;
}
