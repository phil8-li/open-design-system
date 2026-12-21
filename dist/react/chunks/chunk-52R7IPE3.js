"use client";

// src/lib/utils.ts
import { clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";
var CHROME_RUNGS = ["badge", "body", "body-sm", "caption"];
var twMerge = /* @__PURE__ */ extendTailwindMerge({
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
