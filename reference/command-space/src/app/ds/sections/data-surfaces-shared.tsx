"use client"

// Fixtures and widths shared by the three files that data-surfaces.tsx split
// into when /ds regrouped onto the product's screen regions: the source-glyph
// atoms (data-surfaces-ui.tsx), the analytics charts
// (data-surfaces-project-details.tsx) and the portfolio/memory/layout surfaces
// (data-surfaces-project-details-tables.tsx). Nothing new is declared here —
// every value below is the one those sections were already reading.

import * as fx from "../ds-fixtures"

/** Grid-card width for a compact analytics preview (project-workspace.tsx:134 rail). */
export const CARD_W = 320
/** Reader width — fx.readerWidth is the shipped "Reader width" design-control value. */
export const READER_W = fx.readerWidth

// ---------------------------------------------------------------------------
// Memory fixtures
// ---------------------------------------------------------------------------

export const memoryStage = fx.stage.memory
export const emptyMemoryStage = fx.emptyStage.memory
