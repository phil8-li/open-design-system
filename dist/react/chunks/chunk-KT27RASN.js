"use client";

// src/components/ui/cell.tsx
import { jsx } from "react/jsx-runtime";
function Cell({
  as,
  cellType = "List cell",
  cellSize,
  selected,
  ...rest
}) {
  const Root = as ?? "div";
  return /* @__PURE__ */ jsx(
    Root,
    {
      "data-slot": "cell",
      "data-cell-type": cellType,
      "data-cell-size": cellSize,
      "data-cell-state": selected ? "selected" : void 0,
      ...rest
    }
  );
}
function region(name) {
  return function Region({
    as,
    ...rest
  }) {
    const Tag = as ?? "span";
    return /* @__PURE__ */ jsx(Tag, { "data-cell-region": name, ...rest });
  };
}
var CellLeading = region("leading");
var CellText = region("text");
var CellTrailing = region("trailing");

export {
  Cell,
  CellLeading,
  CellText,
  CellTrailing
};
