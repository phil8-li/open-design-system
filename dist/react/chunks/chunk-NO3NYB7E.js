"use client";

// src/lib/utils.ts
import { clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// src/lib/typography.ts
var SEMIBOLD_WEIGHT = 600;
var typeTokenOrder = [
  "display",
  "h1",
  "h2",
  "h3",
  "h4",
  "body",
  "bodySemibold",
  "bodySm",
  "bodySmSemibold",
  "caption",
  "captionSemibold"
];
var typeTokens = {
  display: {
    label: "Display",
    size: 40,
    line: 44,
    kind: "heading",
    weight: 650,
    tracking: -0.035,
    usage: "Marketing-scale hero titles. One per view, never in a lane."
  },
  h1: {
    label: "Heading 1",
    size: 36,
    line: 40,
    kind: "heading",
    weight: 650,
    tracking: -0.035,
    usage: "Primary page or expanded-artifact title."
  },
  h2: {
    label: "Heading 2",
    size: 32,
    line: 36,
    kind: "heading",
    weight: 650,
    tracking: -0.03,
    usage: "Section titles and the default minimized card title."
  },
  h3: {
    label: "Heading 3",
    size: 24,
    line: 26,
    kind: "heading",
    weight: 650,
    tracking: -0.025,
    usage: "Sub-sections and dense card titles."
  },
  h4: {
    label: "Heading 4",
    size: 20,
    line: 22,
    kind: "heading",
    weight: 650,
    tracking: -0.02,
    usage: "Small titling above grouped content."
  },
  body: {
    label: "Body",
    size: 16,
    line: 26,
    kind: "body",
    weight: 400,
    tracking: -0.02,
    utility: "text-body",
    usage: "Default reading copy inside the reader, the lead paragraph, and the 16px chrome rung: dialog titles and prominent row text."
  },
  bodySemibold: {
    label: "Body Semi bold",
    size: 16,
    line: 26,
    kind: "body",
    weight: SEMIBOLD_WEIGHT,
    tracking: -0.02,
    semibold: true,
    usage: "A run of reading copy given weight \u2014 a lede, a defined term."
  },
  bodySm: {
    label: "Body Small",
    size: 14,
    line: 22,
    kind: "body",
    weight: 400,
    tracking: -0.01,
    utility: "text-body-sm",
    usage: "Minimized card preview, secondary copy, and the UI workhorse: sidebar rows, buttons, tabs, menu items."
  },
  bodySmSemibold: {
    label: "Body Small Semi bold",
    size: 14,
    line: 22,
    kind: "body",
    weight: SEMIBOLD_WEIGHT,
    tracking: -0.01,
    semibold: true,
    usage: "The emphasised line in secondary copy."
  },
  caption: {
    label: "Caption",
    size: 12,
    line: 16,
    kind: "label",
    weight: 500,
    tracking: 0,
    utility: "text-caption",
    usage: "Metadata, timestamps, footnotes, and every 12px chrome label."
  },
  captionSemibold: {
    label: "Caption Semi bold",
    size: 12,
    line: 16,
    kind: "label",
    weight: SEMIBOLD_WEIGHT,
    semibold: true,
    tracking: 0,
    usage: "The micro-label register: table headers, kickers, badge text. A caps kicker is this token plus the component's own casing (EYEBROW)."
  }
};
var chromeTokenOrder = ["badge"];
var chromeTokens = {
  badge: {
    label: "Badge",
    utility: "text-badge",
    size: 10,
    line: 10,
    tracking: 0,
    usage: "Badges and compact metadata only; the dedicated sub-12px role."
  }
};

// src/lib/utils.ts
var CHROME_RUNGS = [
  ...chromeTokenOrder.map((token) => chromeTokens[token].utility),
  ...typeTokenOrder.map((token) => typeTokens[token].utility).filter((utility) => Boolean(utility))
].map((utility) => utility.slice("text-".length));
var twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: CHROME_RUNGS }]
    }
  }
});
function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export {
  cn
};
