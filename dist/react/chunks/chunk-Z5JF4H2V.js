"use client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "./chunk-HHHLHOEE.js";
import {
  iconSize
} from "./chunk-CXMFTCV4.js";

// src/components/ui/document-link.tsx
import * as React from "react";
import { ChevronDownIcon, FileTextIcon } from "@phil8-li/open-icon-library/react";
import { jsx, jsxs } from "react/jsx-runtime";
var control = "flex min-w-0 max-w-full text-caption text-muted-foreground hover:underline";
var target = {
  pointerEvents: "auto",
  minWidth: "var(--touch-target)",
  minHeight: "var(--touch-target)",
  alignItems: "flex-start"
};
var glyph = { "aria-hidden": true, size: iconSize.inline.px, className: "shrink-0" };
function DocumentLink({ documents, header = false, fallback, onOpen, labels }) {
  const [open, setOpen] = React.useState(false);
  const first = documents[0];
  if (!first) return fallback ?? null;
  const more = documents.length - 1;
  const menu = labels?.menu ?? "Linked documents";
  const title = (doc) => doc.title.trim() || labels?.untitled || "Untitled";
  const archived = labels?.archived ?? "Archived";
  const name = (doc, count) => [
    title(doc),
    doc.archived && archived,
    count > 0 && (labels?.more?.(count) ?? (count === 1 ? "1 more document" : `${count} more documents`))
  ].filter(Boolean).join(", ");
  const contents = (doc, count, choose = false) => /* @__PURE__ */ jsxs("span", { className: "flex min-w-0 items-center gap-1", children: [
    /* @__PURE__ */ jsx(FileTextIcon, { ...glyph }),
    /* @__PURE__ */ jsx("span", { className: "truncate", children: title(doc) }),
    doc.archived && /* @__PURE__ */ jsx("span", { className: "shrink-0", children: archived }),
    count > 0 && /* @__PURE__ */ jsxs("bdi", { className: "shrink-0", children: [
      "+",
      count
    ] }),
    choose && /* @__PURE__ */ jsx(ChevronDownIcon, { ...glyph })
  ] });
  const link = (doc, inMenu = false) => /* @__PURE__ */ jsx(
    "a",
    {
      ...!inMenu && { "data-slot": "document-link" },
      href: doc.href,
      "aria-label": name(doc, inMenu ? 0 : more),
      className: inMenu ? "min-h-11" : control,
      style: inMenu ? void 0 : target,
      onClick: (event) => {
        if (!onOpen || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        setOpen(false);
        onOpen(doc);
      },
      children: contents(doc, inMenu ? 0 : more)
    }
  );
  return /* @__PURE__ */ jsx("span", { className: "flex min-w-0 w-fit max-w-full text-caption", style: { height: "1lh" }, children: !header || !more ? link(first) : /* @__PURE__ */ jsxs(DropdownMenu, { open, onOpenChange: setOpen, children: [
    /* @__PURE__ */ jsx(
      DropdownMenuTrigger,
      {
        "data-slot": "document-link",
        className: control,
        style: target,
        "aria-label": `${menu}, ${name(first, more)}`,
        children: contents(first, more, true)
      }
    ),
    /* @__PURE__ */ jsx(DropdownMenuContent, { align: "start", "aria-label": menu, children: documents.map((doc) => /* @__PURE__ */ jsx(DropdownMenuItem, { asChild: true, children: link(doc, true) }, doc.href)) })
  ] }) });
}

export {
  DocumentLink
};
