"use client";

// src/lib/icon-tokens.ts
var ICON_PX = {
  marker: 12,
  inline: 14,
  action: 16,
  chrome: 18,
  header: 20,
  feature: 24
};
var iconSize = {
  marker: {
    px: ICON_PX.marker,
    class: "size-3",
    usage: "Passive status markers, dense inline pills."
  },
  inline: {
    px: ICON_PX.inline,
    class: "size-3.5",
    usage: "Secondary / inline chrome, breadcrumb, small tags."
  },
  action: {
    px: ICON_PX.action,
    class: "size-4",
    usage: "Default action icons \u2014 rows, toolbars, menus, closes."
  },
  chrome: {
    px: ICON_PX.chrome,
    class: "size-4.5",
    // 18px, on the 4px grid (Tailwind v4 dynamic spacing)
    usage: "Primary floating chrome \u2014 create, search fields, reader header."
  },
  header: {
    px: ICON_PX.header,
    class: "size-5",
    usage: "Details-view header controls \u2014 back arrow, right-panel toggle."
  },
  feature: {
    px: ICON_PX.feature,
    class: "size-6",
    usage: "Feature moments \u2014 empty states, success confirmation."
  }
};
var ICON_STROKE_QUIET = 1.75;
var HEADER_ICON_CLASS = "size-[var(--header-icon-size,20px)]";
var CARD_BAND_ICON_SIZE_VAR = "--card-band-icon-size";
var cardBandIconStyle = {
  width: `var(${CARD_BAND_ICON_SIZE_VAR}, ${iconSize.action.px}px)`,
  height: `var(${CARD_BAND_ICON_SIZE_VAR}, ${iconSize.action.px}px)`
};

export {
  iconSize,
  ICON_STROKE_QUIET,
  HEADER_ICON_CLASS,
  CARD_BAND_ICON_SIZE_VAR,
  cardBandIconStyle
};
