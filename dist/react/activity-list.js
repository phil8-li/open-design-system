"use client";
"use client";

// src/components/ui/activity-list.tsx
import * as React from "react";

// src/lib/activity-bands.ts
function activityBands(items) {
  const n = items.length;
  if (n === 0) return [];
  const prevRowUnread = new Array(n);
  let lastRowUnread = false;
  for (let i = 0; i < n; i++) {
    prevRowUnread[i] = lastRowUnread;
    const item = items[i];
    if (item.kind === "row") {
      lastRowUnread = Boolean(item.unread);
    }
  }
  const nextRowUnread = new Array(n);
  let upcomingRowUnread = false;
  for (let i = n - 1; i >= 0; i--) {
    nextRowUnread[i] = upcomingRowUnread;
    const item = items[i];
    if (item.kind === "row") {
      upcomingRowUnread = Boolean(item.unread);
    }
  }
  const tinted = new Array(n);
  for (let i = 0; i < n; i++) {
    const item = items[i];
    tinted[i] = item.kind === "row" ? Boolean(item.unread) : prevRowUnread[i] && nextRowUnread[i];
  }
  const bands = new Array(n);
  for (let i = 0; i < n; i++) {
    if (!tinted[i]) {
      bands[i] = "none";
      continue;
    }
    const above = i > 0 && tinted[i - 1];
    const below = i < n - 1 && tinted[i + 1];
    if (!above && !below) bands[i] = "single";
    else if (!above && below) bands[i] = "start";
    else if (above && below) bands[i] = "middle";
    else bands[i] = "end";
  }
  return bands;
}
function resolveActivityStatus(input) {
  if (input.running) return "running";
  if (input.unread) return "unread";
  if (typeof input.time === "string" && input.time.trim().length > 0) return "time";
  return "none";
}
function activityInitials(name, explicit) {
  const custom = explicit?.trim();
  if (custom) return Array.from(custom).slice(0, 2).join("").toUpperCase();
  const cleaned = name?.trim();
  if (!cleaned) return "";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return Array.from(parts[0]).slice(0, 2).join("").toUpperCase();
  const first = Array.from(parts[0])[0] ?? "";
  const last = Array.from(parts[parts.length - 1])[0] ?? "";
  return `${first}${last}`.toUpperCase();
}
function activityStatusAnnouncement(input) {
  const parts = [];
  const spokenTime = (input.timeLabel ?? input.time)?.trim();
  if (spokenTime) parts.push(spokenTime);
  if (input.running) {
    const label = (input.runningLabel ?? "Running").trim();
    if (label) parts.push(label);
  }
  if (input.unread) {
    const label = (input.unreadLabel ?? "Unread").trim();
    if (label) parts.push(label);
  }
  return parts.join(", ");
}

// src/components/ui/activity-list.tsx
import { jsx, jsxs } from "react/jsx-runtime";
function joinClasses(a, b) {
  return b ? `${a} ${b}` : a;
}
function AvatarFace({
  avatar,
  className
}) {
  const [failedSrc, setFailedSrc] = React.useState(null);
  const src = avatar.src?.trim();
  const showImage = Boolean(src) && failedSrc !== src;
  const initials = activityInitials(avatar.name, avatar.initials);
  return /* @__PURE__ */ jsx("span", { className, "data-corner-shape": "round", children: showImage ? /* @__PURE__ */ jsx(
    "img",
    {
      src,
      alt: "",
      onError: () => setFailedSrc(src ?? null)
    }
  ) : initials });
}
function IdentitySlot({ identity }) {
  if (identity.kind === "pair") {
    return /* @__PURE__ */ jsxs("div", { className: "ods-act-id", "aria-hidden": "true", children: [
      /* @__PURE__ */ jsx(AvatarFace, { avatar: identity.first, className: "ods-act-face" }),
      /* @__PURE__ */ jsx(AvatarFace, { avatar: identity.second, className: "ods-act-face" })
    ] });
  }
  if (identity.kind === "system") {
    return /* @__PURE__ */ jsx("div", { className: "ods-act-id", "aria-hidden": "true", children: /* @__PURE__ */ jsx("span", { className: "ods-act-plate", "data-corner-shape": "round", children: identity.icon }) });
  }
  return /* @__PURE__ */ jsx("div", { className: "ods-act-id", "aria-hidden": "true", children: /* @__PURE__ */ jsx(AvatarFace, { avatar: identity, className: "ods-act-avatar" }) });
}
function ActivityRow({
  identity,
  title,
  detail,
  preview,
  time,
  timeLabel,
  unread = false,
  running = false,
  band,
  onOpen,
  href,
  disabled = false,
  actions,
  labels,
  className,
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedBy,
  ...rest
}) {
  const baseId = React.useId();
  const titleId = `${baseId}-title`;
  const detailId = detail != null ? `${baseId}-detail` : void 0;
  const metaId = `${baseId}-meta`;
  const resolvedBand = band ?? (unread ? "single" : "none");
  const status = resolveActivityStatus({ running, unread, time });
  const isInteractive = Boolean(href || onOpen);
  const spokenMeta = activityStatusAnnouncement({
    time,
    timeLabel,
    running,
    unread,
    runningLabel: labels?.running,
    unreadLabel: labels?.unread
  });
  const labelledBy = ariaLabel ? void 0 : [titleId, detailId, spokenMeta ? metaId : void 0].filter(Boolean).join(" ");
  const triggerProps = {
    className: "ods-act-trigger",
    "aria-label": ariaLabel,
    "aria-labelledby": labelledBy,
    "aria-describedby": ariaDescribedBy
  };
  return /* @__PURE__ */ jsx(
    "div",
    {
      ...rest,
      "data-slot": "activity-row",
      "data-band": resolvedBand,
      "data-status": status,
      "data-unread": unread ? "true" : void 0,
      "data-running": running ? "true" : void 0,
      "data-interactive": isInteractive && !disabled ? "true" : void 0,
      "data-disabled": disabled ? "true" : void 0,
      className: joinClasses("ods-activity-row", className),
      children: /* @__PURE__ */ jsxs("div", { className: "ods-act-surface", children: [
        href ? /* @__PURE__ */ jsx(
          "a",
          {
            ...triggerProps,
            href: disabled ? void 0 : href,
            "aria-disabled": disabled || void 0,
            tabIndex: disabled ? -1 : void 0,
            onClick: disabled ? (event) => event.preventDefault() : onOpen ? () => onOpen() : void 0
          }
        ) : onOpen ? /* @__PURE__ */ jsx(
          "button",
          {
            ...triggerProps,
            type: "button",
            disabled,
            onClick: onOpen
          }
        ) : null,
        /* @__PURE__ */ jsxs("div", { className: "ods-act-grid", children: [
          /* @__PURE__ */ jsx(IdentitySlot, { identity }),
          /* @__PURE__ */ jsxs("div", { className: "ods-act-body", children: [
            /* @__PURE__ */ jsxs("div", { className: "ods-act-text", "aria-hidden": isInteractive ? "true" : void 0, children: [
              /* @__PURE__ */ jsx("div", { id: titleId, className: "ods-act-title", children: title }),
              detail != null && /* @__PURE__ */ jsx("div", { id: detailId, className: "ods-act-detail", children: detail })
            ] }),
            actions != null && /* @__PURE__ */ jsx("div", { className: "ods-act-actions", children: actions })
          ] }),
          preview != null && /* @__PURE__ */ jsx("div", { className: "ods-act-preview", "aria-hidden": "true", children: preview }),
          /* @__PURE__ */ jsxs("div", { className: "ods-act-status", "aria-hidden": "true", children: [
            status === "running" && /* @__PURE__ */ jsx("span", { className: "ods-act-spin", "data-corner-shape": "round" }),
            status === "unread" && /* @__PURE__ */ jsx("span", { className: "ods-act-dot", "data-corner-shape": "round" }),
            status === "time" && /* @__PURE__ */ jsx("span", { className: "ods-act-time", children: time?.trim() })
          ] })
        ] }),
        spokenMeta && /* @__PURE__ */ jsx(
          "span",
          {
            id: metaId,
            className: "ods-act-sr",
            "aria-hidden": isInteractive ? "true" : void 0,
            children: spokenMeta
          }
        )
      ] })
    }
  );
}
function ActivityHeading({
  as: Tag = "h3",
  band = "none",
  children,
  className,
  ...rest
}) {
  return /* @__PURE__ */ jsx(
    "div",
    {
      ...rest,
      "data-slot": "activity-heading",
      "data-band": band,
      className: joinClasses("ods-activity-heading", className),
      children: /* @__PURE__ */ jsx(Tag, { className: "ods-act-head", children })
    }
  );
}
function ActivityRowPlaceholder({
  detail = true,
  preview = false,
  titleWidth = "52%",
  detailWidth = "74%",
  shimmer = true,
  className,
  ...rest
}) {
  const shimmerAttr = shimmer ? "true" : void 0;
  return /* @__PURE__ */ jsx(
    "div",
    {
      ...rest,
      "data-slot": "activity-row-placeholder",
      "aria-hidden": "true",
      className: joinClasses("ods-activity-row", className),
      children: /* @__PURE__ */ jsx("div", { className: "ods-act-surface", children: /* @__PURE__ */ jsxs("div", { className: "ods-act-grid", children: [
        /* @__PURE__ */ jsx("div", { className: "ods-act-id", children: /* @__PURE__ */ jsx(
          "span",
          {
            className: "ods-act-avatar ods-act-ph",
            "data-shimmer": shimmerAttr,
            "data-corner-shape": "round"
          }
        ) }),
        /* @__PURE__ */ jsxs("div", { className: "ods-act-body", children: [
          /* @__PURE__ */ jsx(
            "span",
            {
              className: "ods-act-ph ods-act-ph-line",
              "data-shimmer": shimmerAttr,
              style: { width: titleWidth }
            }
          ),
          detail && /* @__PURE__ */ jsx(
            "span",
            {
              className: "ods-act-ph ods-act-ph-line",
              "data-shimmer": shimmerAttr,
              style: { width: detailWidth }
            }
          )
        ] }),
        preview && /* @__PURE__ */ jsx(
          "div",
          {
            className: "ods-act-preview ods-act-ph",
            "data-shimmer": shimmerAttr
          }
        ),
        /* @__PURE__ */ jsx("div", { className: "ods-act-status", children: /* @__PURE__ */ jsx(
          "span",
          {
            className: "ods-act-ph ods-act-ph-status",
            "data-shimmer": shimmerAttr,
            "data-corner-shape": "round"
          }
        ) })
      ] }) })
    }
  );
}
export {
  ActivityHeading,
  ActivityRow,
  ActivityRowPlaceholder,
  activityBands,
  activityInitials,
  activityStatusAnnouncement,
  resolveActivityStatus
};
