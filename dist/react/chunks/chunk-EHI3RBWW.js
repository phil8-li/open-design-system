"use client";
import {
  iconSize
} from "./chunk-CXMFTCV4.js";
import {
  Button
} from "./chunk-RWN5ODHI.js";

// src/components/ui/proposal-block.tsx
import * as React from "react";
import { CheckIcon } from "@phil8-li/open-icon-library/react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var defaults = {
  working: "Working\u2026",
  done: "Done",
  failed: "Couldn\u2019t apply changes",
  unavailable: "No longer available",
  edited: "You edited this after adding it, so it can\u2019t be undone here.",
  already: "is already there.",
  conflict: "This changed since you last opened it.",
  refresh: "Refresh",
  folder: "Folder",
  undo: "Undo",
  retry: "Retry",
  expand: "Show all",
  collapse: "Show less",
  table: "Table preview"
};
var cellStyle = {
  minWidth: "6rem",
  padding: "var(--space-2xs) var(--space-sm)",
  verticalAlign: "top",
  border: "1px solid var(--border)",
  textAlign: "start"
};
var actionStyle = { maxWidth: "100%", overflowWrap: "anywhere" };
function Preview({ parts, promotedTitle, labels }) {
  const id = React.useId();
  const inner = React.useRef(null);
  const [long, setLong] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  React.useLayoutEffect(() => {
    const node = inner.current;
    const measure = () => setLong(node.offsetHeight > 10 * parseFloat(getComputedStyle(node).lineHeight));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return /* @__PURE__ */ jsxs("div", { className: "min-w-0 text-body", children: [
    /* @__PURE__ */ jsx("div", { id, style: expanded ? void 0 : { maxHeight: "10lh", overflow: "clip" }, children: /* @__PURE__ */ jsx("div", { ref: inner, className: "flex flex-col gap-1 wrap-anywhere", style: { whiteSpace: "pre-wrap" }, children: parts.map((part, index) => {
      if (part.kind === "text") {
        if (!index && promotedTitle && part.text.trim().replace(/^#{1,6}\s+/u, "").replace(/\s+/gu, " ") === promotedTitle)
          return /* @__PURE__ */ jsx("strong", { children: promotedTitle }, index);
        return /* @__PURE__ */ jsx("p", { children: part.text }, index);
      }
      if (part.kind === "todo") return /* @__PURE__ */ jsxs("label", { className: "flex gap-2", children: [
        /* @__PURE__ */ jsx("span", { className: "flex shrink-0 items-center", style: { height: "1lh" }, children: /* @__PURE__ */ jsx(
          "input",
          {
            type: "checkbox",
            checked: part.checked,
            disabled: true,
            className: "size-4",
            style: { margin: 0, accentColor: "var(--primary)" }
          }
        ) }),
        part.checked ? /* @__PURE__ */ jsx("s", { className: "text-muted-foreground", children: part.text }) : /* @__PURE__ */ jsx("span", { children: part.text })
      ] }, index);
      return /* @__PURE__ */ jsx(
        "div",
        {
          role: "region",
          "aria-label": labels.table,
          tabIndex: long && !expanded ? -1 : 0,
          className: "overflow-x-auto",
          children: /* @__PURE__ */ jsxs("table", { children: [
            /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsx("tr", { children: part.columns.map((title, i) => /* @__PURE__ */ jsx("th", { scope: "col", style: cellStyle, children: title }, i)) }) }),
            /* @__PURE__ */ jsx("tbody", { children: part.rows.map((row, r) => /* @__PURE__ */ jsx("tr", { children: row.map((value, c) => /* @__PURE__ */ jsx("td", { style: cellStyle, children: value }, c)) }, r)) })
          ] })
        },
        index
      );
    }) }) }),
    long && /* @__PURE__ */ jsx(
      Button,
      {
        type: "button",
        size: "sm",
        variant: "link",
        multiline: true,
        style: actionStyle,
        "aria-controls": id,
        "aria-expanded": expanded,
        onClick: () => setExpanded(!expanded),
        children: expanded ? labels.collapse : labels.expand
      }
    )
  ] });
}
function ProposalBlock({
  parts,
  promotedTitle,
  folder,
  state,
  label,
  primary,
  secondary,
  onRetry,
  onRefresh,
  onUndo,
  status,
  link,
  labels: custom
}) {
  const labels = { ...defaults, ...custom };
  const done = state === "done";
  const busy = state === "working";
  const receipt = done || state === "edited";
  const review = !receipt && state !== "unavailable" && state !== "already";
  const conflict = state === "conflict";
  const destination = folder?.options.find((option) => option.value === folder.value);
  const folderText = destination && /* @__PURE__ */ jsxs("span", { children: [
    labels.folder,
    " ",
    destination.label
  ] });
  const receiptLink = link && /* @__PURE__ */ jsx("a", { href: link.href, className: "underline", style: { lineHeight: "var(--touch-target)" }, children: link.label });
  const actions = React.useRef(null);
  const group = React.useRef(null);
  const focused = React.useRef(false);
  React.useLayoutEffect(() => {
    const root = group.current;
    const active = root.ownerDocument.activeElement;
    if (focused.current && (active === root.ownerDocument.body || active === root || busy && actions.current?.contains(active))) {
      const target = busy ? root : actions.current?.querySelector("button:enabled") ?? root.querySelector("a") ?? root;
      target.focus({ preventScroll: true });
    }
  }, [state]);
  const main = done ? { label: labels.undo, onSelect: onUndo } : state === "failed" ? { label: labels.retry, onSelect: onRetry ?? primary.onSelect } : primary;
  return /* @__PURE__ */ jsxs(
    "section",
    {
      ref: group,
      "data-slot": "proposal-block",
      "data-state": state,
      "aria-label": label,
      tabIndex: -1,
      onFocus: () => {
        focused.current = true;
      },
      onBlur: (event) => {
        if (!event.currentTarget.contains(event.relatedTarget) && !event.target.matches(":disabled")) focused.current = false;
      },
      className: "flex min-w-0 w-full gap-3 text-body-sm text-foreground wrap-anywhere",
      style: review ? {
        flexDirection: "column",
        padding: "var(--space-lg)",
        borderRadius: "var(--radius-3xl)",
        background: "var(--card)",
        border: "1px solid var(--border)"
      } : { alignItems: "center", flexWrap: "wrap" },
      children: [
        review && parts.length > 0 && /* @__PURE__ */ jsx(Preview, { parts, promotedTitle, labels }),
        /* @__PURE__ */ jsxs(
          "div",
          {
            role: "status",
            className: "flex min-w-0 items-center gap-2 text-muted-foreground",
            style: {
              flex: receipt ? "1 1 10rem" : void 0,
              flexWrap: "wrap",
              position: state === "ready" && !status ? "absolute" : void 0
            },
            children: [
              receipt && /* @__PURE__ */ jsx(CheckIcon, { "aria-hidden": true, className: "shrink-0", size: iconSize.action.px }),
              state === "already" && receiptLink,
              /* @__PURE__ */ jsx("span", { children: status ?? (state === "ready" ? "" : receipt ? labels.done : labels[state]) }),
              receipt && /* @__PURE__ */ jsxs(Fragment, { children: [
                receiptLink,
                folderText
              ] }),
              state === "edited" && /* @__PURE__ */ jsx("span", { style: { flexBasis: "100%" }, children: labels.edited })
            ]
          }
        ),
        (review || done) && /* @__PURE__ */ jsx(
          "div",
          {
            ref: actions,
            "aria-busy": busy,
            className: "flex flex-wrap items-center gap-2",
            onKeyDown: (event) => {
              if (event.key === "Enter" && event.repeat) event.preventDefault();
            },
            style: { justifyContent: "flex-end", maxWidth: "100%" },
            children: conflict ? /* @__PURE__ */ jsx(
              Button,
              {
                type: "button",
                size: "sm",
                multiline: true,
                style: actionStyle,
                variant: "secondary",
                disabled: !onRefresh,
                onClick: () => onRefresh?.(),
                children: labels.refresh
              }
            ) : /* @__PURE__ */ jsxs(Fragment, { children: [
              review && folder && (folder.onChange ? /* @__PURE__ */ jsxs("label", { className: "flex min-w-0 items-center gap-1", children: [
                labels.folder,
                /* @__PURE__ */ jsxs(
                  "select",
                  {
                    className: "min-w-0",
                    style: { minHeight: "var(--touch-target)", background: "var(--card)" },
                    disabled: busy,
                    value: folder.value,
                    onChange: (event) => folder.onChange?.(event.target.value),
                    children: [
                      !destination && /* @__PURE__ */ jsx("option", { value: folder.value, disabled: true, children: "\u2014" }),
                      folder.options.map((option) => /* @__PURE__ */ jsx("option", { value: option.value, children: option.label }, option.value))
                    ]
                  }
                )
              ] }) : folderText),
              /* @__PURE__ */ jsx(
                Button,
                {
                  type: "button",
                  size: "sm",
                  multiline: true,
                  style: actionStyle,
                  disabled: busy || !done && !!folder && !destination,
                  variant: done ? "ghost" : "default",
                  onClick: () => main.onSelect(),
                  children: main.label
                }
              ),
              review && secondary?.map((choice, i) => /* @__PURE__ */ jsx(
                Button,
                {
                  type: "button",
                  size: "sm",
                  multiline: true,
                  style: actionStyle,
                  disabled: busy,
                  variant: "ghost",
                  onClick: () => choice.onSelect(),
                  children: choice.label
                },
                i
              ))
            ] })
          }
        )
      ]
    }
  );
}

export {
  ProposalBlock
};
