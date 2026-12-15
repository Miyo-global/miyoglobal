"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { CmsImage, Field, Issue, Values } from "@/cms/fields";
import { formatIst } from "@/lib/ist";
import { Icon } from "../../../icons";
import { useUi } from "../../../ui";
import { useLeaveGuard } from "../../leave-guard";
import { MediaPicker, type MediaItem } from "../../media-picker";
import { discardDraftAction, publishAction, resetAction, restoreAction, saveDraftAction, type CmsResult } from "../actions";

type Props = {
  sectionKey: string;
  label: string;
  description: string;
  fields: Field[];
  live: Values;
  draft: Values | null;
  isCustom: boolean;
  publishedAt: string | null;
  canPublish: boolean;
  media: MediaItem[];
  preview: { path: string; url: string; live: string }[];
  history: { id: number; action: string; by: string; at: string }[];
};

const ACTIONS: Record<string, string> = { publish: "Published", reset: "Reset to original", promote: "Promoted from staging" };

export function ContentEditor(p: Props) {
  const ui = useUi();
  const router = useRouter();
  const [value, setValue] = useState<Values>(p.draft ?? p.live);
  const [saved, setSaved] = useState(JSON.stringify(p.draft ?? p.live));
  const [version, setVersion] = useState(0);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const [picker, setPicker] = useState<((m: CmsImage) => void) | null>(null);
  const dirty = JSON.stringify(value) !== saved;
  useLeaveGuard(dirty, ui.confirm);

  // A server round trip (publish, discard, restore) brings new props: start again from them.
  const incoming = JSON.stringify(p.draft ?? p.live);
  const lastIncoming = useRef(incoming);
  useEffect(() => {
    if (incoming === lastIncoming.current) return;
    lastIncoming.current = incoming;
    setValue(JSON.parse(incoming));
    setSaved(incoming);
    setVersion((v) => v + 1);
  }, [incoming]);

  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current;
    if (picker && d && !d.open) d.showModal();
    if (!picker && d?.open) d.close();
  }, [picker]);

  function act(fn: () => Promise<CmsResult>, after?: () => void) {
    setError("");
    start(async () => {
      let res: CmsResult;
      try {
        res = await fn();
      } catch {
        res = { ok: false, error: "The server did not respond. Check your connection and try again." };
      }
      if (!res.ok) {
        setIssues(res.issues ?? []);
        setError(res.error);
        return;
      }
      setIssues([]);
      if (res.message) ui.toast(res.message);
      after?.();
      router.refresh();
    });
  }

  const json = () => JSON.stringify(value);
  const saveDraft = () => act(() => saveDraftAction(p.sectionKey, json()), () => setSaved(json()));
  const publish = async () => {
    if (!(await ui.confirm("Publish these changes to the live site now?", "Publish"))) return;
    act(() => publishAction(p.sectionKey, json()), () => setSaved(json()));
  };
  const discard = async () => {
    if (!(await ui.confirm("Discard the unpublished changes? The live content stays as it is.", "Discard"))) return;
    act(() => discardDraftAction(p.sectionKey));
  };
  const reset = async () => {
    if (!(await ui.confirm("Put the original wording back on the live site? This is kept in history, so you can restore the current version later.", "Reset"))) return;
    act(() => resetAction(p.sectionKey));
  };
  const restore = async (id: number) => {
    if (dirty && !(await ui.confirm("Replace your unsaved changes with this version?", "Load version"))) return;
    act(() => restoreAction(id));
  };
  const openPreview = (url: string) => {
    // Preview shows the saved draft, so save first when there are edits.
    const win = window.open("about:blank", "_blank");
    const go = () => {
      if (win) win.location.href = url;
    };
    if (!dirty) return go();
    act(() => saveDraftAction(p.sectionKey, json()), () => {
      setSaved(json());
      go();
    });
  };

  const hasDraft = !!p.draft;
  return (
    <div className="cms">
      <div className="page-head">
        <div>
          <h1>{p.label}</h1>
          <p className="muted">{p.description}</p>
          <p className="small muted">
            {hasDraft || dirty ? <span className="pill draft">Unpublished changes</span> : p.isCustom ? <span className="pill published">Live</span> : <span className="pill archived">Original wording</span>}{" "}
            {p.publishedAt ? `Last published ${formatIst(new Date(p.publishedAt))}` : "Never published from Studio"}
          </p>
        </div>
      </div>

      <div className="cms-bar card" role="toolbar" aria-label="Content actions">
        <button type="button" className="btn secondary" onClick={saveDraft} disabled={pending || !dirty}>
          {pending ? "Working…" : "Save draft"}
        </button>
        {p.canPublish && (
          <button type="button" className="btn primary" onClick={publish} disabled={pending || (!dirty && !hasDraft)}>
            Publish
          </button>
        )}
        {p.preview.map((v) => (
          <button key={v.path} type="button" className="btn ghost" onClick={() => openPreview(v.url)} disabled={pending}>
            Preview {v.path}
          </button>
        ))}
        <span className="grow" />
        {hasDraft && (
          <button type="button" className="btn ghost" onClick={discard} disabled={pending}>
            Discard draft
          </button>
        )}
        {p.canPublish && p.isCustom && (
          <button type="button" className="btn danger-ghost" onClick={reset} disabled={pending}>
            Reset to original
          </button>
        )}
      </div>

      {error && (
        <div className="error banner" role="alert">
          <p>{error}</p>
          {issues.length > 1 && (
            <ul>
              {issues.slice(0, 8).map((i) => (
                <li key={`${i.path}:${i.message}`}>{i.message}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div key={version} className="cms-fields">
        {p.fields.map((f) => (
          <FieldInput key={f.key} field={f} value={value[f.key]} path={f.key} issues={issues} onChange={(v) => setValue((old) => ({ ...old, [f.key]: v }))} onPickImage={(cb) => setPicker(() => cb)} top />
        ))}
      </div>

      <section className="card">
        <h2>History</h2>
        {p.history.length ? (
          <ul className="list">
            {p.history.map((h) => (
              <li key={h.id}>
                <span className="grow">
                  {ACTIONS[h.action] ?? h.action} by {h.by}
                </span>
                <time className="muted small" dateTime={h.at}>
                  {formatIst(new Date(h.at))}
                </time>
                {h.action !== "reset" && (
                  <button type="button" className="btn ghost sm" onClick={() => restore(h.id)} disabled={pending}>
                    Load as draft
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">Nothing published yet. The site shows the original wording.</p>
        )}
        {p.preview.length > 0 && (
          <p className="small muted mt">
            Live:{" "}
            {p.preview.map((v, i) => (
              <span key={v.path}>
                {i > 0 && " · "}
                <a href={v.live} target="_blank" rel="noopener noreferrer">
                  {v.path}
                </a>
              </span>
            ))}
          </p>
        )}
      </section>

      <dialog ref={dialog} className="picker-dialog" aria-labelledby="cms-picker-title" onClose={() => setPicker(null)}>
        {picker && (
          <section className="card picker">
            <div className="card-head">
              <h2 id="cms-picker-title">Choose an image</h2>
              <button type="button" className="btn ghost sm" onClick={() => setPicker(null)}>
                Close
              </button>
            </div>
            <MediaPicker
              items={p.media}
              onPick={(m) => {
                picker({ url: m.url, alt: m.alt, width: m.width, height: m.height });
                setPicker(null);
              }}
            />
          </section>
        )}
      </dialog>
    </div>
  );
}

/* ---------- Field inputs ---------- */

type InputProps = {
  field: Field;
  value: unknown;
  path: string;
  issues: Issue[];
  onChange: (v: unknown) => void;
  onPickImage: (cb: (m: CmsImage) => void) => void;
  top?: boolean;
};

const idFor = (path: string) => `cms-${path.replace(/[^a-zA-Z0-9]+/g, "-")}`;

function issueFor(issues: Issue[], path: string) {
  return issues.find((i) => i.path === path)?.message;
}

function emptyFor(f: Field): unknown {
  switch (f.type) {
    case "number":
      return 0;
    case "list":
      return [];
    case "image":
      return null;
    case "group":
      return emptyItem(f.fields);
    case "items":
      return Array.from({ length: f.min ?? 0 }, () => emptyItem(f.fields));
    default:
      return "";
  }
}

function emptyItem(fields: Field[], extra?: Record<string, unknown>): Values {
  return { ...extra, ...Object.fromEntries(fields.map((f) => [f.key, emptyFor(f)])) };
}

function FieldInput({ field: f, value, path, issues, onChange, onPickImage, top }: InputProps) {
  const id = idFor(path);
  const problem = issueFor(issues, path);
  const help = f.help ? <span className="muted small block">{f.help}</span> : null;
  const err = problem ? (
    <span className="error small block" id={`${id}-err`}>
      {problem}
    </span>
  ) : null;
  const a11y = { "aria-invalid": problem ? true : undefined, "aria-describedby": problem ? `${id}-err` : undefined };

  switch (f.type) {
    case "text":
    case "url":
    case "email":
      return (
        <div className="field">
          <label htmlFor={id}>{f.label}</label>
          <input id={id} type={f.type === "email" ? "email" : "text"} value={String(value ?? "")} maxLength={f.type === "text" ? (f.max ?? 300) : 500} onChange={(e) => onChange(e.target.value)} {...a11y} />
          {help}
          {err}
        </div>
      );
    case "textarea":
      return (
        <div className="field">
          <label htmlFor={id}>{f.label}</label>
          <textarea id={id} value={String(value ?? "")} maxLength={f.max ?? 4000} rows={Math.min(8, Math.max(2, Math.ceil(String(value ?? "").length / 90)))} onChange={(e) => onChange(e.target.value)} {...a11y} />
          <span className={`counter${String(value ?? "").length > (f.max ?? 4000) ? " bad" : ""}`}>
            {String(value ?? "").length} / {f.max ?? 4000}
          </span>
          {help}
          {err}
        </div>
      );
    case "number":
      return (
        <div className="field">
          <label htmlFor={id}>{f.label}</label>
          <input id={id} type="number" value={Number(value ?? 0)} min={f.min} max={f.max} onChange={(e) => onChange(e.target.valueAsNumber)} {...a11y} />
          {help}
          {err}
        </div>
      );
    case "list":
      return <ListInput field={f} value={Array.isArray(value) ? (value as string[]) : []} id={id} help={help} err={err} a11y={a11y} onChange={onChange} />;
    case "image": {
      const img = value as CmsImage | null;
      return (
        <div className="field cms-image">
          <span className="label">{f.label}</span>
          {img ? (
            <figure>
              <Image src={img.url} alt={img.alt} width={240} height={Math.round((240 * img.height) / img.width)} unoptimized />
              <figcaption className="muted small">{img.alt}</figcaption>
            </figure>
          ) : (
            <p className="muted small">Built-in photo (the one shipped with the site).</p>
          )}
          <div className="row">
            <button type="button" className="btn secondary sm" onClick={() => onPickImage((m) => onChange(m))}>
              <Icon name="media" size={16} />
              {img ? "Change image" : "Choose from media"}
            </button>
            {img && (
              <button type="button" className="btn ghost sm" onClick={() => onChange(null)}>
                Use built-in photo
              </button>
            )}
          </div>
          {help}
          {err}
        </div>
      );
    }
    case "group": {
      const obj = (value && typeof value === "object" ? value : {}) as Values;
      const body = (
        <>
          {help}
          {f.fields.map((sub) => (
            <FieldInput key={sub.key} field={sub} value={obj[sub.key]} path={`${path}.${sub.key}`} issues={issues} onChange={(v) => onChange({ ...obj, [sub.key]: v })} onPickImage={onPickImage} />
          ))}
        </>
      );
      return top ? (
        <section className="card" aria-labelledby={`${id}-h`}>
          <h2 id={`${id}-h`}>{f.label}</h2>
          {body}
        </section>
      ) : (
        <fieldset className="cms-group">
          <legend>{f.label}</legend>
          {body}
        </fieldset>
      );
    }
    case "items": {
      const list = Array.isArray(value) ? (value as Values[]) : [];
      const set = (i: number, v: Values) => onChange(list.map((x, j) => (j === i ? v : x)));
      const move = (i: number, d: -1 | 1) => {
        const next = [...list];
        [next[i], next[i + d]] = [next[i + d], next[i]];
        onChange(next);
      };
      const canAdd = !f.fixed && list.length < (f.max ?? 40);
      const canRemove = !f.fixed && list.length > (f.min ?? 0);
      const noun = f.itemLabel ?? "item";
      const body = (
        <>
          {help}
          {err}
          <ol className="cms-items">
            {list.map((item, i) => {
              const title = String(item[f.titleKey] ?? "").trim() || `New ${noun}`;
              const itemPath = `${path}.${i}`;
              const bad = issues.some((x) => x.path.startsWith(`${itemPath}.`) || x.path === itemPath);
              return (
                <li key={i}>
                  <ItemDetails startOpen={bad || list.length <= 2 || !String(item[f.titleKey] ?? "").trim()} forceOpen={bad}>
                    <summary className={bad ? "bad" : undefined}>
                      <span className="grow">
                        {i + 1}. {title}
                      </span>
                    </summary>
                    <div className="cms-item-body">
                      {f.fields.map((sub) => (
                        <FieldInput key={sub.key} field={sub} value={item[sub.key]} path={`${itemPath}.${sub.key}`} issues={issues} onChange={(v) => set(i, { ...item, [sub.key]: v })} onPickImage={onPickImage} />
                      ))}
                      {!f.fixed && (
                        <div className="row">
                          <button type="button" className="btn ghost sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${title} up`}>
                            Move up
                          </button>
                          <button type="button" className="btn ghost sm" onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label={`Move ${title} down`}>
                            Move down
                          </button>
                          <span className="grow" />
                          {canRemove && (
                            <button type="button" className="btn danger-ghost sm" onClick={() => onChange(list.filter((_, j) => j !== i))}>
                              Remove {noun}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </ItemDetails>
                </li>
              );
            })}
          </ol>
          {canAdd && (
            <button type="button" className="btn secondary sm" onClick={() => onChange([...list, emptyItem(f.fields, f.itemDefaults)])}>
              <Icon name="plus" size={16} />
              Add {noun}
            </button>
          )}
        </>
      );
      return top ? (
        <section className="card" aria-labelledby={`${id}-h`}>
          <h2 id={`${id}-h`}>{f.label}</h2>
          {body}
        </section>
      ) : (
        <fieldset className="cms-group">
          <legend>{f.label}</legend>
          {body}
        </fieldset>
      );
    }
  }
}

/** A list entry that remembers whether the editor opened it; opens itself when it has an error. */
function ItemDetails({ startOpen, forceOpen, children }: { startOpen: boolean; forceOpen: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(startOpen);
  return (
    <details open={open || forceOpen} onToggle={(e) => setOpen(e.currentTarget.open)}>
      {children}
    </details>
  );
}

function ListInput({
  field: f,
  value,
  id,
  help,
  err,
  a11y,
  onChange,
}: {
  field: Extract<Field, { type: "list" }>;
  value: string[];
  id: string;
  help: React.ReactNode;
  err: React.ReactNode;
  a11y: Record<string, unknown>;
  onChange: (v: unknown) => void;
}) {
  // Raw text is kept locally so blank lines can be typed; the saved value drops them.
  const [text, setText] = useState(value.join("\n"));
  return (
    <div className="field">
      <label htmlFor={id}>{f.label}</label>
      <textarea
        id={id}
        value={text}
        rows={Math.min(10, Math.max(3, value.length + 1))}
        onChange={(e) => {
          setText(e.target.value);
          onChange(
            e.target.value
              .split("\n")
              .map((l) => l.trim())
              .filter(Boolean),
          );
        }}
        {...a11y}
      />
      {help}
      {err}
    </div>
  );
}
