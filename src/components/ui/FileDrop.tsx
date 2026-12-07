"use client";

import { useId, useRef, useState } from "react";

const MAX = 3 * 1024 * 1024;
const OK = /\.(pdf|docx)$/i;

/** CV upload: drag and drop or the file picker (never drag-only), visible file name with a remove button, client checks. */
export function FileDrop({ name = "cv", label = "CV", required, hint = "PDF or DOCX, up to 3 MB." }: { name?: string; label?: string; required?: boolean; hint?: string }) {
  const id = useId().replace(/:/g, "");
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);

  function accept(f: File | null, list?: FileList) {
    setError("");
    if (!f) return setFile(null);
    if (!OK.test(f.name)) return reject("Please choose a PDF or DOCX file.");
    if (f.size > MAX) return reject("That file is larger than 3 MB.");
    if (list && input.current) input.current.files = list;
    setFile(f);
  }
  function reject(msg: string) {
    setError(msg);
    setFile(null);
    if (input.current) input.current.value = "";
    input.current?.setCustomValidity(msg);
  }

  return (
    <div className="field field-full">
      <span className="field-label" id={`${id}-label`}>
        {label}
        {required ? <span className="field-req"> (required)</span> : <span className="field-opt"> (optional)</span>}
      </span>
      <div
        className={`filedrop${over ? " is-over" : ""}${file ? " has-file" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          accept(e.dataTransfer.files[0] ?? null, e.dataTransfer.files);
        }}
      >
        <input
          ref={input}
          id={id}
          className="filedrop-input"
          type="file"
          name={name}
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          required={required}
          aria-labelledby={`${id}-label`}
          aria-describedby={`${id}-hint ${id}-err`}
          onChange={(e) => {
            e.currentTarget.setCustomValidity("");
            accept(e.currentTarget.files?.[0] ?? null);
          }}
        />
        {file ? (
          <div className="filedrop-file">
            <span className="mono">{file.name}</span>
            <span className="small muted">{Math.max(1, Math.round(file.size / 1024))} KB</span>
            <button
              type="button"
              className="btn btn-ghost filedrop-remove"
              onClick={() => {
                if (input.current) input.current.value = "";
                setFile(null);
                input.current?.focus();
              }}
            >
              <span>Remove</span>
            </button>
          </div>
        ) : (
          <label htmlFor={id} className="filedrop-prompt">
            <span className="filedrop-cta">Choose a file</span> <span className="muted">or drop it here</span>
          </label>
        )}
      </div>
      <p id={`${id}-hint`} className="field-hint small muted">
        {hint}
      </p>
      <p id={`${id}-err`} className="field-error" role={error ? "alert" : undefined}>
        {error}
      </p>
    </div>
  );
}
