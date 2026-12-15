"use client";

import { Node, NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from "@tiptap/react";
import { useState } from "react";
import { htmlBlockFrame, HTML_BLOCK_MAX } from "@/lib/content";

function HtmlBlockView({ node, updateAttributes, deleteNode, editor, extension }: NodeViewProps) {
  const canEdit = editor.isEditable && !!extension.options.admin;
  const code = String(node.attrs.code ?? "");
  const [preview, setPreview] = useState(false);
  return (
    <NodeViewWrapper className="html-block" data-drag-handle="">
      <div className="html-block-head" contentEditable={false}>
        <b>Custom HTML / Script</b>
        <span>Runs on this post only, in a sandboxed frame.</span>
        <button type="button" className="btn ghost sm" onClick={() => setPreview(!preview)}>{preview ? "Edit code" : "Preview"}</button>
        {canEdit && <button type="button" className="btn danger-ghost sm" onClick={deleteNode}>Remove</button>}
      </div>
      {preview ? (
        <div dangerouslySetInnerHTML={{ __html: htmlBlockFrame(code) }} />
      ) : (
        <textarea
          className="mono"
          aria-label="Custom HTML, CSS and JavaScript"
          spellCheck={false}
          rows={14}
          maxLength={HTML_BLOCK_MAX}
          value={code}
          readOnly={!canEdit}
          placeholder={"<div id=\"tool\"></div>\n<style>#tool{...}</style>\n<script>/* runs on the live post */</script>"}
          onChange={(e) => updateAttributes({ code: e.target.value })}
          style={{ width: "100%", minHeight: 200, fontSize: 13 }}
        />
      )}
    </NodeViewWrapper>
  );
}

/** Atom block holding raw HTML/CSS/JS in its `code` attr; rendered on the site as a sandboxed iframe (see htmlBlockFrame). */
export const HtmlBlock = Node.create<{ admin: boolean }>({
  name: "htmlBlock",
  addOptions() {
    return { admin: false };
  },
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return { code: { default: "" } };
  },
  parseHTML() {
    return [{ tag: "div[data-html-block]", getAttrs: (el) => ({ code: (el as HTMLElement).getAttribute("data-code") ?? "" }) }];
  },
  renderHTML({ node }) {
    return ["div", { "data-html-block": "", "data-code": node.attrs.code }];
  },
  addNodeView() {
    return ReactNodeViewRenderer(HtmlBlockView);
  },
});
