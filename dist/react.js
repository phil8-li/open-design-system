"use client";
"use client";
import {
  TabStrip
} from "./react/chunks/chunk-T7BVQRQV.js";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from "./react/chunks/chunk-PBZDAE75.js";
import {
  LayoutScope
} from "./react/chunks/chunk-ACHYAUDF.js";
import {
  DocumentLink
} from "./react/chunks/chunk-WSANSN2J.js";
import {
  ProposalBlock
} from "./react/chunks/chunk-EHI3RBWW.js";
import {
  defaultTabStripColors
} from "./react/chunks/chunk-GSQV32XI.js";
import {
  NavSwapStaticProvider
} from "./react/chunks/chunk-OMRASEKP.js";
import "./react/chunks/chunk-HS6RI6PW.js";
import "./react/chunks/chunk-XD4U5VGU.js";
import {
  useImeGuard
} from "./react/chunks/chunk-42VIIGBL.js";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarResizeHandle,
  SidebarSeparator,
  SidebarTrigger,
  useOptionalSidebar,
  useSidebar,
  useSidebarReflow
} from "./react/chunks/chunk-HM7IEHXB.js";
import "./react/chunks/chunk-RTHUXRJU.js";
import "./react/chunks/chunk-3I7M7N2L.js";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  tooltipMotionClassName,
  useWarmHover
} from "./react/chunks/chunk-UEPRGYKL.js";
import {
  AppMotionProvider
} from "./react/chunks/chunk-VFLZVBBY.js";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from "./react/chunks/chunk-WO6GRDAH.js";
import "./react/chunks/chunk-VLU4N4PZ.js";
import "./react/chunks/chunk-CXMFTCV4.js";
import "./react/chunks/chunk-I3N3M3JN.js";
import "./react/chunks/chunk-KEIY7PP5.js";
import "./react/chunks/chunk-S6HU3BIG.js";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from "./react/chunks/chunk-D7U7DMDR.js";
import {
  PortalContainerProvider,
  usePortalContainer
} from "./react/chunks/chunk-JYDYYPNS.js";
import {
  Cell,
  CellLeading,
  CellText,
  CellTrailing
} from "./react/chunks/chunk-KT27RASN.js";
import {
  EmptyState
} from "./react/chunks/chunk-R665KVKC.js";
import {
  Button
} from "./react/chunks/chunk-RWN5ODHI.js";
import {
  buttonVariants
} from "./react/chunks/chunk-I2C2WBIF.js";
import {
  Input
} from "./react/chunks/chunk-A72WE2D3.js";
import {
  Separator
} from "./react/chunks/chunk-IS4CQ6DD.js";
import {
  SKELETON_SHAPE_CLASS,
  Skeleton
} from "./react/chunks/chunk-YISL6R3R.js";
import "./react/chunks/chunk-AON3I57L.js";
import {
  Textarea
} from "./react/chunks/chunk-IDWZI4GW.js";
import "./react/chunks/chunk-47LU6E6M.js";

// src/components/ui/choice-card.tsx
import * as React from "react";
import { ChevronRightIcon } from "@phil8-li/open-icon-library/react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var defaults = {
  recommended: "Recommended",
  other: "Other",
  send: "Send",
  cancel: "Cancel",
  accept: "Accept",
  sendBack: "Send back",
  copy: "Copy",
  invalid: "This question is unavailable.",
  submitting: "Sending\u2026",
  settled: "Done",
  failed: "Couldn\u2019t send. Try again."
};
function ChoiceCard({ question, variant = "choice", state = "asking", message, labels, options, recommended, review, onAction }) {
  const id = React.useId();
  const ime = useImeGuard();
  const [draft, setDraft] = React.useState(null);
  const trigger = React.useRef(null);
  const editor = React.useRef(null);
  const receipt = React.useRef(null);
  const restore = React.useRef(false);
  const editing = draft !== null;
  const busy = state === "submitting";
  const done = state === "settled";
  const reviewing = variant === "review";
  const valid = question.trim() && (reviewing ? !!review?.trim() : options && options.length >= 2 && options.length <= 4 && options.every((option) => typeof option?.label === "string" && option.label.trim()) && recommended !== void 0 && Number.isInteger(recommended) && !!options[recommended]);
  const label = (key) => labels?.[key] ?? defaults[key];
  const prompt = label(reviewing ? "sendBack" : "other");
  const failed = !valid || state === "failed";
  const status = !valid ? label("invalid") : busy ? label("submitting") : message ?? (state === "asking" ? "" : label(state));
  React.useLayoutEffect(() => {
    if (!restore.current || busy) return;
    if (document.activeElement !== document.body) return;
    restore.current = false;
    if (done) receipt.current?.focus();
    else if (editing) editor.current?.focus();
    else trigger.current?.focus();
  }, [busy, done, editing]);
  function send() {
    if (!busy && draft?.trim()) onAction({ type: reviewing ? "sendBack" : "other", text: draft });
  }
  function cancel() {
    restore.current = true;
    setDraft(null);
  }
  function navigate(event) {
    if (busy || event.defaultPrevented || !(event.target instanceof HTMLButtonElement)) return;
    if (event.repeat && event.key === "Enter") event.preventDefault();
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.nativeEvent.isComposing) return;
    if (event.target.dataset.slot !== "choice-option") return;
    const rows2 = Array.from(event.currentTarget.querySelectorAll('[data-slot="choice-option"]'));
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      const step = event.key === "ArrowUp" ? -1 : 1;
      rows2[(rows2.indexOf(event.target) + step + rows2.length) % rows2.length].focus();
    } else if (!event.repeat && /^[a-e]$/i.test(event.key)) {
      const row = rows2[event.key.toUpperCase().charCodeAt(0) - 65];
      if (!row) return;
      event.preventDefault();
      row.focus();
      row.click();
    }
  }
  const control = { type: "button", disabled: busy, multiline: true, size: "sm", className: "max-w-full min-w-0" };
  const rows = reviewing || !options ? [] : editing ? options : [...options, { label: prompt }];
  const rowProps = {
    type: "button",
    disabled: busy,
    style: { alignItems: "flex-start", textAlign: "start", marginInline: "calc(-1 * var(--space-sm))" },
    className: "flex min-h-11 min-w-0 px-2 gap-3 rounded-lg py-3 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
  };
  return /* @__PURE__ */ jsxs(
    "section",
    {
      "data-slot": "choice-card",
      "data-variant": variant,
      "data-state": valid ? state : "failed",
      "aria-labelledby": id,
      "aria-busy": !!valid && busy,
      className: "grid min-w-0 gap-3 rounded-3xl border border-border text-body-sm text-foreground wrap-anywhere",
      style: { backgroundColor: "var(--card)", padding: "var(--space-lg)" },
      onFocus: () => {
        restore.current = true;
      },
      onBlur: (event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) restore.current = false;
      },
      onKeyDown: navigate,
      children: [
        /* @__PURE__ */ jsx("div", { id, className: "text-body font-semibold", children: question }),
        reviewing && /* @__PURE__ */ jsx("div", { style: { whiteSpace: "pre-wrap" }, children: review }),
        valid && !done && /* @__PURE__ */ jsxs(Fragment, { children: [
          reviewing && /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap gap-2", children: [
            /* @__PURE__ */ jsx(Button, { ...control, onClick: () => onAction({ type: "accept" }), children: label("accept") }),
            /* @__PURE__ */ jsx(Button, { ...control, variant: "quiet", onClick: () => onAction({ type: "copy" }), children: label("copy") })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "grid min-w-0", children: [
            rows.map(({ label: name, reason }, index) => {
              const other = index === options?.length;
              const letter = String.fromCharCode(65 + index);
              return /* @__PURE__ */ jsxs(
                "button",
                {
                  ref: other ? trigger : void 0,
                  ...rowProps,
                  "data-slot": "choice-option",
                  "aria-labelledby": id + "label" + index,
                  "aria-keyshortcuts": letter,
                  "aria-describedby": reason ? id + index : void 0,
                  onClick: () => other ? setDraft("") : onAction({ type: "choose", index }),
                  children: [
                    /* @__PURE__ */ jsx(
                      "span",
                      {
                        "aria-hidden": "true",
                        className: "grid size-5 shrink-0 place-items-center border border-border text-caption font-medium text-muted-foreground",
                        style: { borderRadius: "var(--radius-xs)", marginBlockStart: "var(--space-3xs)", minInlineSize: "1.5em", minBlockSize: "1.5em" },
                        children: letter
                      }
                    ),
                    /* @__PURE__ */ jsxs("span", { className: "min-w-0", children: [
                      /* @__PURE__ */ jsxs("span", { id: id + "label" + index, className: "flex flex-wrap items-center gap-x-2", children: [
                        name,
                        index === recommended && /* @__PURE__ */ jsx("span", { className: "text-caption text-muted-foreground", children: label("recommended") })
                      ] }),
                      reason && /* @__PURE__ */ jsx("span", { id: id + index, className: "block text-caption text-muted-foreground", children: reason })
                    ] })
                  ]
                },
                index
              );
            }),
            reviewing && !editing && /* @__PURE__ */ jsxs("button", { ref: trigger, ...rowProps, onClick: () => setDraft(""), children: [
              /* @__PURE__ */ jsx("span", { className: "min-w-0 flex-1", children: prompt }),
              /* @__PURE__ */ jsx(ChevronRightIcon, { "aria-hidden": "true", className: "size-5 shrink-0 text-muted-foreground rtl:rotate-180" })
            ] }),
            editing && /* @__PURE__ */ jsx(
              Input,
              {
                ref: editor,
                autoFocus: true,
                controlSize: "comfortable",
                "aria-label": prompt,
                placeholder: prompt,
                value: draft,
                readOnly: busy,
                enterKeyHint: "send",
                onChange: (event) => setDraft(event.target.value),
                onCompositionStart: ime.onCompositionStart,
                onCompositionEnd: ime.onCompositionEnd,
                onKeyDown: (event) => {
                  if (event.defaultPrevented || ime.isComposingKeyDown(event, ["Enter", "Escape"])) return;
                  if (event.key !== "Enter" && event.key !== "Escape") return;
                  event.preventDefault();
                  event.stopPropagation();
                  if (busy || event.repeat) return;
                  if (event.key === "Enter") send();
                  else cancel();
                }
              }
            )
          ] }),
          editing && /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap gap-2", children: [
            /* @__PURE__ */ jsx(Button, { ...control, variant: "quiet", onClick: cancel, children: label("cancel") }),
            /* @__PURE__ */ jsx(Button, { ...control, disabled: busy || !draft.trim(), onClick: send, children: label("send") })
          ] })
        ] }),
        status && /* @__PURE__ */ jsx(
          "span",
          {
            "data-slot": "choice-footer",
            ref: receipt,
            tabIndex: -1,
            role: failed ? "alert" : "status",
            className: "min-w-0 text-caption text-muted-foreground",
            children: status
          }
        )
      ]
    }
  );
}
export {
  AppMotionProvider,
  Button,
  Cell,
  CellLeading,
  CellText,
  CellTrailing,
  ChoiceCard,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  DocumentLink,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  EmptyState,
  Input,
  LayoutScope,
  NavSwapStaticProvider,
  PortalContainerProvider,
  ProposalBlock,
  SKELETON_SHAPE_CLASS,
  Separator,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarResizeHandle,
  SidebarSeparator,
  SidebarTrigger,
  Skeleton,
  TabStrip,
  Textarea,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  buttonVariants,
  defaultTabStripColors,
  tooltipMotionClassName,
  useOptionalSidebar,
  usePortalContainer,
  useSidebar,
  useSidebarReflow,
  useWarmHover
};
