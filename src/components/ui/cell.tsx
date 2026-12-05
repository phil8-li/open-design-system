"use client"

import * as React from "react"

// Cell is the shared structural row: leading add-on, text and trailing add-on.
// The type and size props declare the supported row shape. Surface classes
// supply its appearance; this primitive does not invent another skin.
//
// data-slot="cell" provides a stable identity for design export. A build-generated
// CSS class cannot serve that purpose. Add a shared appearance to its owner when
// multiple surfaces need the same treatment, and update the export matrix with
// the supported type/size combinations.

// The type union contains the row variants used by the current component
// and export matrices. Add a type only with a real consumer and its corresponding
// design component state; unsupported combinations cannot be instanced safely.
export type CellType = "List cell" | "People cell"

// The `Size` axis, and it is the row HEIGHT in px. An axis rather than a
// normalisation because the families genuinely disagree on every number — 52/r14
// with a 36 face in the access roster against 50/r12 with a 28 face in the
// mention palette — and collapsing them onto a majority would push the smaller
// family into the drift bucket. Declared rather than measured: two families can
// share a height (the palette and the context stack are both 50) and differ in
// everything else, so the box cannot answer which one a row is.
export type CellSize = "44" | "50" | "52" | "56" | "68"

// `cellType`/`cellSize` rather than `type`/`size`: most rows in the product are
// <button>s, and `type` there is the submit-behaviour attribute. A prop named
// `type` would have swallowed it and quietly turned every row into a submit
// button inside the one surface that renders in a <form>.
type CellProps<T extends React.ElementType> = {
  as?: T
  cellType?: CellType
  cellSize: CellSize
  // Only ever set when the row is the selected/active one. Rest is the absence of
  // the attribute, matching how the export reads a state it can prove.
  selected?: boolean
} & Omit<React.ComponentPropsWithoutRef<T>, "as" | "cellType" | "cellSize">

export function Cell<T extends React.ElementType = "div">({
  as,
  cellType = "List cell",
  cellSize,
  selected,
  ...rest
}: CellProps<T>) {
  const Root = (as ?? "div") as React.ElementType
  return (
    <Root
      data-slot="cell"
      data-cell-type={cellType}
      data-cell-size={cellSize}
      data-cell-state={selected ? "selected" : undefined}
      {...rest}
    />
  )
}

// The three regions. They exist so the export can read the anatomy off the tree
// instead of inferring it from the rendered text column — the positional
// heuristic in `atom-masters.json` that has to tell a trailing role apart from an
// inline suffix by comparing box edges. A region attribute settles that outright.
//
// Each renders the tag the surface already rendered, so `as` is required wherever
// the existing markup is not a <span> (a <div>/<p> text stack lays out as a block
// and a <span> does not).
type RegionProps<T extends React.ElementType> = {
  as?: T
} & Omit<React.ComponentPropsWithoutRef<T>, "as">

function region(name: "leading" | "text" | "trailing") {
  return function Region<T extends React.ElementType = "span">({
    as,
    ...rest
  }: RegionProps<T>) {
    const Tag = (as ?? "span") as React.ElementType
    return <Tag data-cell-region={name} {...rest} />
  }
}

export const CellLeading = region("leading")
export const CellText = region("text")
export const CellTrailing = region("trailing")
