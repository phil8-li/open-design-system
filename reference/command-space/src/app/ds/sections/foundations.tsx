"use client"

// Foundations — the "All Tokens" reference, in the shape of
// Tokens reference: page title, a right-rail TOC, then one section
// per token family through `DsPageSection` — rule, 24px title, copy-link,
// one-line description, fold toggle — over a Token | Value | Example table.
//
// Every number IN A TABLE comes from `ds-token-data.ts`, generated from
// `docs/figma-conversion/tokens.figma.json` — the same export that syncs the
// Figma variable collections. Nothing there is hand-typed, so the table and the
// Figma variable cannot disagree; if they do, the export is stale and
// `check:figma-variables` is the gate that says so.
//
// Colour used to close with four long blocks of engineering narrative — which
// roles do not flip and why, how chrome ink and decorative ink differ once the
// themes gained a dark chrome, which module subscribes to the appearance, and
// what the dark-legibility ratchet last printed. They went on 24 Aug 2026: this
// page is read by designers, and none of the four answered a question a designer
// arrives with. Each argument still lives at its own declaration in
// `globals.css` and in `docs/`, which is where somebody changing the value is
// already reading.
//
// No `data-ds-state` cells. This is documentation, not a specimen surface: the
// foundation posters already exist in the Figma file (Colour tokens, Icon Set),
// and adding ~140 capturable cells here would inflate the corpus without adding
// a single component state to it.

import * as React from "react"

import {
  ChevronRight,
  CircleDot,
  PanelRight,
  Pencil,
  Search,
  Sparkles,
  type LucideIcon,
} from "@/components/icons/lucide-compat"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { oklchToHex, oklchToHexWithFidelity } from "@/lib/color-conversion"

import { useDsPane } from "../ds-chrome"
import { DsTable, DsCode, DsProse, DS_FOUNDATIONS } from "../ds-docs"
import { DS_GUTTER_X, DsPageSection, DsPageTitle } from "../ds-page-section"
import { IconLibrarySection } from "./icon-library"
import { LayoutResponsiveSection } from "./layout-responsive"
import { MotionSpringCurvesSection, MotionEasingCurvesSection } from "./motion-curves"
import { MotionPlaygroundSection, MotionAppliedSection } from "./motion-demos"
import { RadiusConcentricDemo } from "./radius-concentric-demo"
import { IllustrationsSection } from "./illustrations"
import { ThemeSection } from "./theme"
import {
  DS_COLOR_MODES,
  DS_COLOR_TOKENS,
  DS_ICON_SCALE,
  DS_RADIUS_TOKENS,
  DS_SPACING_TOKENS,
  DS_TEXT_STYLES,
  DS_UI_TEXT_STYLES,
} from "../ds-token-data"
import { DS_BODY } from "../ds-type"

// ---------------------------------------------------------------------------
// Color families display fixed light and dark values side by side. Grouping
// follows the token-name hierarchy so the specimen stays aligned with the ledger.

/** Family — the part of `Background/Secondary (weak)` before the slash. */
function colorFamily(name: string) {
  return name.split("/")[0] ?? name
}

/** Leaf — the part after it, which is what the poster rows are labelled with. */
function colorLeaf(name: string) {
  return name.split("/").slice(1).join("/") || name
}

/**
 * Core vs Extended. A parenthesised modifier — `(weak)`, `(stronger)`,
 * `(strong)` — marks a step off a role that already exists, so it is Extended;
 * everything else is Core. Currently 65 Core / 6 Extended over 11 families.
 */
function isExtendedColor(name: string) {
  return name.includes("(")
}

/** Reading order of the families, matching the Figma frame's group order. */
const COLOR_FAMILY_ORDER = [
  "Text and Icon",
  "Background",
  "Border",
  "Fixed",
  "Overlay",
  "Status",
  "Decorative",
  "Data Vis",
  "Reading",
  "Scrollbar",
  "workspace",
]

/**
 * Does this value paint less than fully opaque? Both notations the export emits
 * carry alpha: 8-digit hex, and `oklch(... / a)` where `a` is a percentage or a
 * 0–1 number. 19 of the 63 tokens are translucent in at least one mode.
 */
function isTranslucentColor(value: string) {
  const v = value.trim()
  const hex = /^#([0-9a-f]{8})$/i.exec(v)
  if (hex) return parseInt(hex[1].slice(6), 16) < 255
  const alpha = /\/\s*([\d.]+)(%?)\s*\)/.exec(v)
  if (!alpha) return false
  return alpha[2] === "%" ? Number(alpha[1]) < 100 : Number(alpha[1]) < 1
}

/** The two cards' own paint, read from the tokens rather than hardcoded. */
function colorTokenValue(name: string, mode: "light" | "dark", fallback: string) {
  const token = DS_COLOR_TOKENS.find((t) => t.name === name)
  return (mode === "light" ? token?.light : token?.dark) ?? fallback
}

// ---------------------------------------------------------------------------
// Reading a token value back, for the poster's hover disclosure
// ---------------------------------------------------------------------------
//
// The poster draws the paint and the leaf name; the number behind it is what a
// designer hovers to get. Both readings below parse the two notations the export
// writes — `#rrggbb(aa)` and `oklch(l c h / a)` — and there is exactly one of
// each, because a second parser is how the swatch and the table start disagreeing
// about the same variable. The oklch conversion is not a derivation of ours
// either: `oklchToHex` owns the gamut-aware sRGB conversion, and this file only
// splits the CSS notation apart and hands it the pieces.

/**
 * A token value the way this page prints it: the sRGB hex the swatch actually
 * paints as, then the opacity when the value paints through — `#FEFEFE 94%`,
 * or plain `#FFFFFF` when it is opaque. `oklch(...)` is how the variable is
 * authored and how `globals.css` reads, but it is not a number a designer can
 * carry to a picker, so nothing on this page shows it.
 *
 * This is the ONE place that decides. The poster's hover disclosure and the
 * reference table both call it, so they cannot start reading differently about
 * the same variable, and the notations are parsed here once — `#rrggbb(aa)` and
 * `oklch(l c h / a)` are all the export writes. A value neither of those covers
 * — a `var()` or `color-mix()` passthrough — comes back UNCHANGED, because a
 * raw value a designer has to go look up beats a hex that is quietly wrong.
 */
function tokenDisplayValue(value: string) {
  const v = value.trim()
  const parsed = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)/.exec(v)
  const hex = parsed
    ? oklchToHex({ l: +parsed[1], c: +parsed[2], h: +parsed[3] })
    : /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v)
      ? v.slice(0, 7).toUpperCase()
      : null
  if (!hex) return v
  const alpha = tokenAlpha(v)
  return `${tokenHexIsExact(v) ? "" : "≈ "}${hex}${
    alpha < 1 ? ` ${Math.round(alpha * 100)}%` : ""
  }`
}

/**
 * Whether `tokenDisplayValue` lost anything on the way out.
 *
 * The chroma walk can project a wide value onto a duller hex, and a disclosure
 * that prints the duller hex without saying so is lying to a designer picking a
 * colour. Which values those are is `oklchToHexWithFidelity`'s answer and not a
 * rule of thumb here: hedging every chromatic value marks 55 of the 91 oklch
 * mode values when 17 are truly clamped, and a hedge worn by most of the page
 * is not read on the few it is true of. Asking the boundary instead happens to
 * mark the same 17 today, but the two questions are not the same one — the
 * boundary would hedge a colour it renders byte-perfect — so the page asks the
 * one it means.
 */
function tokenHexIsExact(value: string) {
  const parsed = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)/.exec(value.trim())
  if (!parsed) return true
  return oklchToHexWithFidelity({ l: +parsed[1], c: +parsed[2], h: +parsed[3] })
    .exact
}

/** `oklch(1 0 0 / 75%)` and `#rrggbbaa` both carry alpha; read it as 0–1. */
function tokenAlpha(value: string) {
  const v = value.trim()
  const hex = /^#([0-9a-f]{8})$/i.exec(v)
  if (hex) return parseInt(hex[1].slice(6), 16) / 255
  const alpha = /\/\s*([\d.]+)(%?)\s*\)/.exec(v)
  if (!alpha) return 1
  return alpha[2] === "%" ? Number(alpha[1]) / 100 : Number(alpha[1])
}

/**
 * @param surface What the dot is sitting on, which is what its hairline has to
 * contrast with. The poster cards paint a fixed mode either way round, so they
 * say which; in the reference table the dots sit on the page, which follows the
 * reader's own theme.
 *
 * No `title`. It carried the raw value, which is the one thing a browser tooltip
 * is worst at showing — half a second late, in the OS's own type, unreachable by
 * touch and unstyleable. The poster row discloses the value through the app's own
 * `Tooltip` instead (see `ColorModeCard`), and the reference table prints it as
 * text in a column of its own, so neither needs one.
 */
function TokenDot({
  value,
  surface,
}: {
  value: string
  surface: "light" | "dark" | "page"
}) {
  return (
    <span className="relative inline-block size-5 shrink-0 overflow-hidden rounded-full">
      {/* A fixed checkerboard distinguishes translucent color from an opaque tint. */}
      {isTranslucentColor(value) ? (
        <span
          className="absolute inset-0"
          style={{
            backgroundImage:
              "conic-gradient(#dcdfe4 0 25%, #ffffff 0 50%, #dcdfe4 0 75%, #ffffff 0)",
            backgroundSize: "10px 10px",
          }}
        />
      ) : null}
      <span className="absolute inset-0" style={{ background: value }} />
      {/* A hairline keeps swatches visible when their color matches the surface. */}
      {surface === "page" ? (
        <span className="absolute inset-0 rounded-full border border-black/10 dark:border-white/15" />
      ) : (
        <span
          className="absolute inset-0 rounded-full"
          style={{
            boxShadow: `inset 0 0 0 1px ${
              surface === "light" ? "rgb(0 0 0 / 0.12)" : "rgb(255 255 255 / 0.18)"
            }`,
          }}
        />
      )}
    </span>
  )
}

/**
 * What a hovered row says: the hex the swatch paints as with its opacity, and
 * the variable to type. Two lines, both `tokenDisplayValue`'s answer and the
 * name — the authored `oklch(...)` used to sit between them and no longer does,
 * because a designer reading a swatch wants the number their picker takes.
 *
 * The `≈` the formatter puts on 17 of the values is doing that dropped line's
 * job. `oklchToHex` walks chroma down until the colour fits sRGB, so
 * `Text and Icon/Link` light reads `≈ #006BB9` rather than the wider blue on
 * screen; the sign says the hex is a projection, and `globals.css` holds the
 * value that is not.
 */
function TokenValueTip({ value, cssVar }: { value: string; cssVar: string }) {
  return (
    <TooltipContent side="top" className="flex-col items-start gap-0.5">
      <span className="font-mono">{tokenDisplayValue(value)}</span>
      <span className="font-mono opacity-70">{cssVar}</span>
    </TooltipContent>
  )
}

function ColorModeCard({
  mode,
  label,
  tokens,
}: {
  mode: "light" | "dark"
  label: string
  tokens: typeof DS_COLOR_TOKENS
}) {
  const surface = colorTokenValue("Background/Primary", mode, mode === "light" ? "#ffffff" : "#000000")
  const ink = colorTokenValue("Text and Icon/Primary", mode, mode === "light" ? "#0c1014" : "#ffffff")
  return (
    <div className="min-w-0 flex-1 p-6" style={{ background: surface, color: ink }}>
      <ul className="flex flex-col gap-4">
        {tokens.map((t) => {
          const value = mode === "light" ? t.light : t.dark
          return (
            // The WHOLE row is the trigger, not the swatch: a 20px circle is a
            // small thing to have to hit for the only number on the page that is
            // not written down.
            //
            // `asChild` onto the `li` itself, so the trigger is NOT focusable.
            // Radix's default trigger is a button, and a button per row is 71
            // tokens x 2 mode cards = 142 tab stops that do nothing on Enter,
            // dropped in front of the rest of the page. The keyboard and screen
            // reader path to these numbers is the Code tab, where every one of
            // them is a table cell you can read, select and copy — a better
            // reading than 142 tooltips, not a worse one. The poster's
            // disclosure is pointer convenience, and it says so by being
            // pointer-only.
            //
            // The shared tooltip owns immediate opening and continuous travel
            // between nearby rows, just as it does for product controls.
            <li key={t.name} className="min-w-0">
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex w-full min-w-0 items-center gap-2">
                    <TokenDot value={value} surface={mode} />
                    <span className="truncate text-body-sm leading-[18px]">
                      {colorLeaf(t.name)}
                    </span>
                  </div>
                </TooltipTrigger>
                <TokenValueTip value={value} cssVar={t.cssVar} />
              </Tooltip>
            </li>
          )
        })}
      </ul>
      <span className="sr-only">{label} mode</span>
    </div>
  )
}

function ColorFamilyGroup({
  family,
  tokens,
}: {
  family: string
  tokens: typeof DS_COLOR_TOKENS
}) {
  const [light, dark] = DS_COLOR_MODES
  const rows = [...tokens].sort((a, b) => colorLeaf(a.name).localeCompare(colorLeaf(b.name)))
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="text-base text-muted-foreground">{family}</p>
      <div className="flex overflow-hidden rounded-2xl border border-border">
        <ColorModeCard mode="light" label={light ?? "Light"} tokens={rows} />
        <ColorModeCard mode="dark" label={dark ?? "Dark"} tokens={rows} />
      </div>
    </div>
  )
}

function ColorTier({
  id,
  title,
  description,
  tokens,
}: {
  id: string
  title: string
  description: string
  tokens: typeof DS_COLOR_TOKENS
}) {
  const families = COLOR_FAMILY_ORDER.map(
    (family) => [family, tokens.filter((t) => colorFamily(t.name) === family)] as const,
  ).filter(([, ts]) => ts.length > 0)

  return (
    <DsPageSection id={id} title={title} description={description} collapsible>
      {/* Wrapping keeps each color family readable in the available width. */}
      <div className="grid grid-cols-3 gap-x-8 gap-y-10 pt-5">
        {families.map(([family, ts]) => (
          <ColorFamilyGroup key={family} family={family} tokens={ts} />
        ))}
      </div>
    </DsPageSection>
  )
}

/**
 * Colour, in two readings.
 *
 * DESIGN is the poster: the Core tier, then the Extended tier, both modes side
 * by side, hover a row for the value. CODE is the one table that carries the
 * CSS variable and the literal light and dark value for every token.
 *
 * They are tabs of one page rather than two sections of it because they answer
 * for different people. A designer scrolling the poster past a 71-row reference
 * table is reading somebody else's document; an engineer looking up a variable
 * name should not have to scroll eleven family grids to reach it. The strip that
 * switches them is chrome, drawn by `ds-chrome.tsx` — see `dsPaneSet` there,
 * which is the one place that decides an address has more than one reading.
 */
function ColorSection() {
  const pane = useDsPane()
  const [light, dark] = DS_COLOR_MODES

  if (pane === "code") {
    // Not `collapsible`. `DsPageSection` persists a fold by section id in
    // `ds-collapsed-sections` and restores it after hydration, and this table
    // used to sit at the bottom of the long page — exactly the thing a reader
    // folds. It is now the only thing on its tab, so a fold saved back then
    // renders the Code reading as a heading, a rule, and nothing at all.
    return (
      <DsPageSection
        id="tokens-color-reference"
        title="All variables"
        description="Every colour token with its CSS variable and its hex in both modes, followed by an opacity when the value paints through. A token with the same value in both columns has no dark treatment of its own."
      >
        <DsTable
          columns={[
            { key: "name", label: "Token", className: "w-72" },
            { key: "cssVar", label: "CSS variable", className: "w-56" },
            { key: "light", label: light ?? "Light" },
            { key: "dark", label: dark ?? "Dark" },
          ]}
          rows={DS_COLOR_TOKENS.map((t) => ({
            key: t.name,
            cells: {
              name: <span className="font-medium text-foreground">{t.name}</span>,
              cssVar: <DsCode>{t.cssVar}</DsCode>,
              light: (
                <span className="inline-flex items-center gap-2">
                  <TokenDot value={t.light} surface="page" />
                  <code className="font-mono text-caption text-muted-foreground">
                    {tokenDisplayValue(t.light)}
                  </code>
                </span>
              ),
              dark: (
                <span className="inline-flex items-center gap-2">
                  <TokenDot value={t.dark} surface="page" />
                  <code className="font-mono text-caption text-muted-foreground">
                    {tokenDisplayValue(t.dark)}
                  </code>
                </span>
              ),
            },
          }))}
        />
      </DsPageSection>
    )
  }

  return (
    <>
      <ColorTier
        id="tokens-color-core"
        title="Core tokens"
        description="The roles a surface reaches for first. One per job, no modifier in the name."
        tokens={DS_COLOR_TOKENS.filter((t) => !isExtendedColor(t.name))}
      />
      <ColorTier
        id="tokens-color-extended"
        title="Extended tokens"
        description="A step off a Core role, parenthesised — a weaker background, a stronger inverse. Reach for these only when the Core role is the wrong weight, never as a second opinion about the same job."
        tokens={DS_COLOR_TOKENS.filter((t) => isExtendedColor(t.name))}
      />
    </>
  )
}

function SpacingSection() {
  return (
    <DsTable
      columns={[
        { key: "name", label: "Token", className: "w-56" },
        { key: "value", label: "Value", className: "w-32" },
        { key: "scope", label: "Figma scope", className: "w-64" },
        { key: "example", label: "Example" },
      ]}
      rows={DS_SPACING_TOKENS.map((t) => ({
        key: t.name,
        cells: {
          name: <span className="font-medium text-foreground">{t.name}</span>,
          value: <code className="font-mono text-caption text-muted-foreground">{t.value}px</code>,
          scope: (
            <span className="font-mono text-badge text-muted-foreground">{t.scope.join(" · ")}</span>
          ),
          example: (
            <span
              className="inline-block h-3 rounded-sm bg-primary"
              style={{ width: t.value }}
            />
          ),
        },
      }))}
    />
  )
}

function RadiusSection() {
  return (
    <>
      {/* 100% smoothing governs every corner the system draws, not only the
          nested pair in the demo below, where it used to live as a badge on
          that card's header. A rule that applies to the whole ladder is stated
          once, above the ladder. */}
      <p className={`pt-3 ${DS_BODY}`}>
        Every corner is drawn at 100% smoothing. The site expresses that as{" "}
        <code className="font-mono text-caption text-foreground">corner-shape: squircle</code>; the
        Figma exporter uses 100% corner smoothing with its measured radius compensation, because the
        two engines do not draw an identical curve from the same raw number.{" "}
        <code className="font-mono text-caption text-foreground">radius/pill</code> is the geometric
        exception: it stays truly round.
      </p>
      <DsTable
        columns={[
          { key: "name", label: "Token", className: "w-56" },
          { key: "cssVar", label: "CSS variable", className: "w-56" },
          { key: "value", label: "Value", className: "w-32" },
          { key: "example", label: "Example" },
        ]}
        rows={DS_RADIUS_TOKENS.map((t) => ({
          key: t.name,
          cells: {
            name: <span className="font-medium text-foreground">{t.name}</span>,
            cssVar: t.cssVar ? <DsCode>{t.cssVar}</DsCode> : <span className="text-neutral-400 dark:text-neutral-500">—</span>,
            value: <code className="font-mono text-caption text-muted-foreground">{t.value}px</code>,
            example: (
              <span
                // Finite rungs stay on a 96px-tall box so none clamp. The pill
                // uses a slimmer true-round capsule; a 999px squircle is not a pill.
                data-corner-shape={t.name === "radius/pill" ? "round" : undefined}
                className={`inline-block w-40 border border-input bg-muted ${t.name === "radius/pill" ? "h-12" : "h-24"}`}
                style={{ borderRadius: t.value }}
              />
            ),
          },
        }))}
      />
    </>
  )
}

// ONE table, one row per size, because that is the system. It was two tables
// (Type scale and UI text), then one table with a Register column, and on
// 21 Aug 2026 the column went too — because by then it had one row on the chrome
// side and eleven on the other, and a column that answers the same way eleven
// times out of twelve is not telling anyone anything.
//
// What the column used to say is now said by "Written as". A rung with a
// `--type-*` group is the tunable half of the system: `typeStyle()` reads it and
// the design-control typography panel can move it. A rung with only a Tailwind utility is
// fixed. Body, Body Small and Caption print BOTH spellings, because a call site
// may write either and they resolve to the same number — which is a fact about
// spelling, not two rungs, and `tests/unit/type-scale-floor.test.ts` (TS-05) is
// what keeps it true.
type TypeRow = {
  name: string
  spellings: string[]
  size: number
  lineHeight: number
  /** Utility-only rungs pin no weight — the call site sets it. */
  weight: number | null
  tracking: number
  /** Ramp tracking is em (it scales with the design-control base); Badge's is px. */
  trackingUnit: "em" | "px"
}

const TYPOGRAPHY_ROWS: TypeRow[] = [
  ...DS_TEXT_STYLES.map<TypeRow>((t) => ({
    name: t.name,
    spellings: t.cssUtility ? [t.cssPrefix, t.cssUtility] : [t.cssPrefix],
    size: t.size,
    lineHeight: t.lineHeight,
    weight: t.weight,
    tracking: t.tracking,
    trackingUnit: "em",
  })),
  ...DS_UI_TEXT_STYLES.map<TypeRow>((t) => ({
    name: t.name,
    spellings: [t.cssUtility],
    size: t.size,
    lineHeight: t.lineHeight,
    weight: null,
    tracking: t.tracking,
    trackingUnit: "px",
  })),
]

function TypographySection() {
  return (
    <DsTable
      columns={[
        { key: "name", label: "Style", className: "w-44" },
        { key: "spelling", label: "Written as", className: "w-56" },
        { key: "size", label: "Size / leading", className: "w-32" },
        { key: "weight", label: "Weight", className: "w-24" },
        { key: "tracking", label: "Tracking", className: "w-28" },
        { key: "example", label: "Example" },
      ]}
      rows={TYPOGRAPHY_ROWS.map((t) => ({
        key: t.name,
        cells: {
          name: <span className="font-medium text-foreground">{t.name}</span>,
          spelling: (
            <span className="flex flex-col items-start gap-1">
              {t.spellings.map((s) => (
                <DsCode key={s}>{s}</DsCode>
              ))}
            </span>
          ),
          size: (
            <code className="font-mono text-caption text-muted-foreground">
              {t.size}/{t.lineHeight}
            </code>
          ),
          weight: (
            <code className="font-mono text-caption text-muted-foreground">
              {t.weight ?? "—"}
            </code>
          ),
          tracking: (
            <code className="font-mono text-caption text-muted-foreground">
              {t.tracking ? `${t.tracking}${t.trackingUnit}` : "0"}
            </code>
          ),
          example: (
            <span
              className="block truncate text-foreground"
              style={{
                // Capped so a 40px Display row does not set the table's row
                // height on its own; the numbers left of it are the contract.
                // `lineHeight` is whole PIXELS (it used to be a ratio), so it
                // has to carry a unit and shrink with the capped size — passing
                // the raw 44 unitless would set 22 × 44 = 968px of leading.
                fontSize: Math.min(t.size, 22),
                lineHeight: `${Math.round((t.lineHeight * Math.min(t.size, 22)) / t.size)}px`,
                // A weight of null means the token pins none, so inheriting is
                // the truthful drawing — the Weight column says "—" beside it.
                fontWeight: t.weight ?? undefined,
                // Tracking is always DECLARED, including the zeros. Sending
                // `undefined` for 0 made Caption and Badge inherit the table's
                // -0.14px and paint the one number the Tracking column swore
                // they did not have.
                letterSpacing: `${t.tracking}${t.trackingUnit}`,
              }}
            >
              Planning
            </span>
          ),
        },
      }))}
    />
  )
}

// One real library glyph per step, picked as the mark that earns that step's
// usage. The Example column used to draw a circle-plus by hand: the only icon
// on the page no call site could reach for, at a stroke width the library does
// not use, so the ladder was demonstrated with ink that is not ours. Sizes come
// from the same generated scale as the Value column, and the mark is the
// exported component itself — the drawing a call site gets, not a picture of it.
export const ICON_STEP_SPECIMEN: Record<string, { Glyph: LucideIcon; concept: string }> = {
  marker: { Glyph: CircleDot, concept: "CircleDot" },
  inline: { Glyph: ChevronRight, concept: "ChevronRight" },
  action: { Glyph: Pencil, concept: "Pencil" },
  chrome: { Glyph: Search, concept: "Search" },
  header: { Glyph: PanelRight, concept: "PanelRight" },
  feature: { Glyph: Sparkles, concept: "Sparkles" },
}

function IconSection() {
  return (
    <>
      {/* The provenance sentence that used to close this paragraph pointed at
          "the Icon Library section below", which was a second foundation until
          the two merged. The heading it now points at is nine lines down the
          same page, and the family description at the top already says it. */}
      <p className={`pt-3 ${DS_BODY}`}>
        Each step is shown at size, with a glyph from the shipped library.
      </p>
      <ul className="grid grid-cols-2 gap-4 py-4 lg:grid-cols-3" aria-label="Icon sizes">
        {DS_ICON_SCALE.map(t => {
          const specimen = ICON_STEP_SPECIMEN[t.name]
          return <li key={t.name} className="flex min-w-0 flex-col gap-3 rounded-lg border border-input p-4">
            <span className="flex min-h-12 items-center">{specimen && <specimen.Glyph size={t.value} className="text-foreground" />}</span>
            <span className="text-sm font-medium">{t.name} <span className="text-muted-foreground">{t.value}px</span></span>
            <span className="text-caption text-muted-foreground">{t.usage}</span>
          </li>
        })}
      </ul>
    </>
  )
}

/**
 * The page gutter, for a body that is one table under the page title rather
 * than a stack of sections.
 *
 * `DsPageTitle` and `DsPageSection` each carry `DS_GUTTER_X` of their own, so
 * the page shell below cannot supply one for everybody: a body made of sections
 * would then sit in two. Whichever a body is, it owns its gutter exactly once —
 * and it is the same gutter, from the same owner, either way.
 */
function BareBody({ children }: { children: React.ReactNode }) {
  return <div className={DS_GUTTER_X}>{children}</div>
}

const SECTION_BODY: Record<string, React.ReactNode> = {
  "tokens-color": <ColorSection />,
  // Its own file for the same reason the icon library has one: every theme × two
  // modes, plus the derivation and the contrast floors, is a page rather than a
  // token table.
  "tokens-theme": <ThemeSection />,
  "illustrations": <IllustrationsSection />,
  "tokens-spacing": (
    <BareBody>
      <SpacingSection />
    </BareBody>
  ),
  // The ladder is a table under the page title, so it takes `BareBody`. The
  // concentric demo is a section of its own — it owns its rule, its 24px title
  // and its `DS_GUTTER_X` — so it must sit OUTSIDE that gutter, not inside it.
  "tokens-radius": (
    <>
      <BareBody>
        <RadiusSection />
      </BareBody>
      <RadiusConcentricDemo />
    </>
  ),
  "tokens-typography": (
    <BareBody>
      <TypographySection />
    </BareBody>
  ),
  // The ladder and the gallery, in that order — the sizes first because they are
  // the decision a reader makes, then the marks those sizes are applied to. They
  // were two foundations until 18 Aug 2026; the split made "Icons" and "Icon
  // library" two nav rows a reader had to choose between before knowing which
  // one held the answer. The gallery stays in its own FILE, because it joins two
  // generated icon sources and would push this one past 500 lines.
  "tokens-icons": (
    <>
      <BareBody>
        <IconSection />
      </BareBody>
      <DsPageSection id="tokens-icons-library" title="Registered icons" collapsible>
        <IconLibrarySection />
      </DsPageSection>
    </>
  ),
  // Four sections, no `BareBody`: each one carries its own `DS_GUTTER_X`, so
  // wrapping them would double the gutter. They run in the order a reader
  // needs them — the numbers, then the shape those numbers make, then the
  // shape moving, then the same motion where the product already spends it.
  // The page's original table lived here until 21 Aug 2026; the spring table
  // in `MotionSpringCurvesSection` carries every column it had and four more,
  // from one tier classifier rather than a second inline ternary.
  "tokens-motion": (
    <>
      <MotionSpringCurvesSection />
      <MotionEasingCurvesSection />
      <MotionPlaygroundSection />
      <MotionAppliedSection />
    </>
  ),
  // Its own file, and the only foundation that is not a token family: it is
  // four steps, three live measures and one arbitration rule, read from the
  // five modules that own them — all but `CONTEXT_CARD_GUTTER`, which is
  // quoted rather than imported and discloses that at its own call site.
  "layout-responsive": <LayoutResponsiveSection />,
}

/**
 * ONE foundation, always. `only` is required, and that is the whole shape of
 * this component now.
 *
 * It used to take `only?` and render every family concatenated when nothing was
 * passed, which is what `/ds/foundations` — "All tokens" — was. Three surfaces
 * then listed the same set: that page, the nav group above it, and the
 * Foundations grid on Getting started. A reader who wanted radius scrolled a
 * 6,000px document past colour and theme to reach it, and the page carried a
 * second copy of the nav on its right edge to make that survivable. Deleting it
 * took the preamble, the on-this-page rail and both `single` branches with it;
 * the "Usage in code" snippet moved to Getting started, which is where somebody
 * who has not used a token yet is actually reading.
 */
export function FoundationsSection({ only }: { only: string }) {
  const foundations = DS_FOUNDATIONS.filter((f) => f.id === only)
  return (
    <section id="ds-foundations" data-ds-foundations="" className="scroll-mt-4">
      {foundations.map((f) => (
        <div key={f.id} className="min-w-0">
          {/* The family name is the page's `<h1>`. It used to be a level-2
              `DsDocsHeading` at 20px, which drew a whole token family smaller
              than the section titles of the page beside it. */}
          <DsPageTitle
            id={f.id}
            title={f.title}
            // `DsPageTitle` already skips a null lede, but `<DsProse>{...}</DsProse>`
            // is truthy whatever it wraps, so a missing description would still
            // print an empty paragraph and its pt-3.
            lede={f.description ? <DsProse>{f.description}</DsProse> : undefined}
          />
          {SECTION_BODY[f.id]}
        </div>
      ))}
    </section>
  )
}
