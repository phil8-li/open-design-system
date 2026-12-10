"use client"

import * as React from "react"

import {
  CONCENTRIC_RADIUS_RULE,
  concentricRadius,
} from "@/lib/concentric-radius"

import { DsPageSection, DsSubSection } from "../ds-page-section"
import { DS_RADIUS_TOKENS, DS_SPACING_TOKENS } from "../ds-token-data"

const SOURCE_URL =
  "https://x.com/steveruizok/status/2072651350719058088?s=20"

const containerRadii = DS_RADIUS_TOKENS.filter(
  (token): token is (typeof DS_RADIUS_TOKENS)[number] & { cssVar: string } =>
    Boolean(token.cssVar)
)

const EXAMPLE_PAIRS = [
  { outer: "radius/3xl", inset: "spacing/xs" },
  { outer: "radius/3xl", inset: "spacing/sm" },
  { outer: "radius/2xl", inset: "spacing/xs" },
  { outer: "radius/lg", inset: "spacing/xs" },
] as const

function radiusTokenAt(value: number) {
  return containerRadii.find((token) => token.value === value)
}

function tokenLabel(name: string) {
  return name.replace("radius/", "").replace("spacing/", "")
}

function smoothedRadiusClass(className = "") {
  return `${className} [corner-shape:var(--corner-smoothing-shape)]`
}

export function RadiusConcentricDemo() {
  const [outerIndex, setOuterIndex] = React.useState(() =>
    containerRadii.findIndex((token) => token.name === "radius/3xl")
  )
  const [insetIndex, setInsetIndex] = React.useState(() =>
    DS_SPACING_TOKENS.findIndex((token) => token.name === "spacing/xs")
  )

  const outer = containerRadii[outerIndex]
  const inset = DS_SPACING_TOKENS[insetIndex]
  const innerValue = concentricRadius(outer.value, inset.value)
  const inner = radiusTokenAt(innerValue)
  const innerCss = inner ? `var(${inner.cssVar})` : `${innerValue}px`
  const resultLabel =
    innerValue === 0
      ? "square"
      : inner
        ? `${inner.name} · ${innerValue}px`
        : `${innerValue}px · off-ramp`
  const pairIsOnRamp = innerValue === 0 || Boolean(inner)

  function loadExample(outerName: string, insetName: string) {
    setOuterIndex(containerRadii.findIndex((token) => token.name === outerName))
    setInsetIndex(DS_SPACING_TOKENS.findIndex((token) => token.name === insetName))
  }

  return (
    // A section of the radius page in its own right, not a card inside the
    // token table — which is why it takes the page's own section rule and the
    // 24px section rank rather than a 16px hand-typed heading under a 36px
    // page title.
    <DsPageSection
      id="concentric-radius"
      title="Keep the corners concentric"
      description={
        <>
          Subtract the real inset between the two edges. Repeating the outer radius makes the gap
          pinch at the corner; rounding the result only approximates the relationship.
        </>
      }
      collapsible
    >
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[var(--radius-lg)] bg-muted px-4 py-3">
        <code className="font-mono text-body-sm font-medium text-foreground">
          {CONCENTRIC_RADIUS_RULE}
        </code>
        <a
          href={SOURCE_URL}
          target="_blank"
          rel="noreferrer"
          className="text-body-sm font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          See Steve Ruiz’s original demonstration ↗
        </a>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(240px,0.72fr)_minmax(0,1.6fr)]">
        <div className="grid content-start gap-6">
          <label htmlFor="concentric-outer-radius" className="grid gap-2">
            <span className="flex items-baseline justify-between gap-3 text-body-sm font-medium text-foreground">
              Outer radius
              <output
                htmlFor="concentric-outer-radius"
                className="font-mono text-caption text-muted-foreground"
              >
                {outer.name} · {outer.value}px
              </output>
            </span>
            <input
              id="concentric-outer-radius"
              type="range"
              min={0}
              max={containerRadii.length - 1}
              step={1}
              value={outerIndex}
              aria-valuetext={`${outer.name}, ${outer.value} pixels`}
              onChange={(event) => setOuterIndex(Number(event.target.value))}
              className="h-11 w-full cursor-pointer accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
          </label>

          <label htmlFor="concentric-inset" className="grid gap-2">
            <span className="flex items-baseline justify-between gap-3 text-body-sm font-medium text-foreground">
              Inset
              <output
                htmlFor="concentric-inset"
                className="font-mono text-caption text-muted-foreground"
              >
                {inset.name} · {inset.value}px
              </output>
            </span>
            <input
              id="concentric-inset"
              type="range"
              min={0}
              max={DS_SPACING_TOKENS.length - 1}
              step={1}
              value={insetIndex}
              aria-valuetext={`${inset.name}, ${inset.value} pixels`}
              onChange={(event) => setInsetIndex(Number(event.target.value))}
              className="h-11 w-full cursor-pointer accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
          </label>

          <div className="rounded-[var(--radius-lg)] border border-border bg-muted/40 px-4 py-3">
            <p className="font-mono text-caption text-muted-foreground">
              {outer.value}px − {inset.value}px = {innerValue}px
            </p>
            <p className="pt-1 text-body-sm font-medium text-foreground">Inner: {resultLabel}</p>
            <p className="pt-1 text-caption leading-4 text-muted-foreground">
              {pairIsOnRamp
                ? "This matches a shared corner size."
                : "No shared corner size matches this pair."}
            </p>
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <figure data-radius-example="derived" className="grid gap-4">
            <figcaption>
              <span className="flex items-center justify-between gap-3">
                <span className="text-body-sm font-semibold text-foreground">Derived radius</span>

              </span>
              <span className="text-caption text-muted-foreground">
                The corner gap stays even.
              </span>
            </figcaption>
            <div
              aria-hidden="true"
              data-corner-smoothing="100"
              className={smoothedRadiusClass(
                "h-48 min-w-0 border border-border bg-muted"
              )}
              style={{ borderRadius: `var(${outer.cssVar})`, padding: inset.value }}
            >
              <div
                className={smoothedRadiusClass(
                  "size-full border border-primary/35 bg-background"
                )}
                style={{ borderRadius: innerCss }}
              />
            </div>
          </figure>

          <figure data-radius-example="repeated" className="grid gap-4">
            <figcaption>
              <span className="flex items-center justify-between gap-3">
                <span className="text-body-sm font-semibold text-foreground">Repeated radius</span>

              </span>
              <span className="text-caption text-muted-foreground">The corner gap pinches.</span>
            </figcaption>
            <div
              aria-hidden="true"
              data-corner-smoothing="100"
              className={smoothedRadiusClass(
                "h-48 min-w-0 border border-border bg-muted"
              )}
              style={{ borderRadius: `var(${outer.cssVar})`, padding: inset.value }}
            >
              <div
                className={smoothedRadiusClass(
                  "size-full border border-border bg-background"
                )}
                style={{ borderRadius: `var(${outer.cssVar})` }}
              />
            </div>
          </figure>
        </div>
      </div>

      {/* `sub` is the LOOK — the third and quietest rung — while `as="h3"` is
          the RANK, because this block's parent is the section's own `<h2>`. */}
      <DsSubSection
        tier="sub"
        as="h3"
        title="Shared sizes"
        description="Choose a pair to compare."
      >
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {EXAMPLE_PAIRS.map((example) => {
            const exampleOuter = containerRadii.find(
              (token) => token.name === example.outer
            )!
            const exampleInset = DS_SPACING_TOKENS.find(
              (token) => token.name === example.inset
            )!
            const exampleInnerValue = concentricRadius(exampleOuter.value, exampleInset.value)
            const exampleInner = radiusTokenAt(exampleInnerValue)
            const selected =
              outer.name === example.outer && inset.name === example.inset

            return (
              <button
                key={`${example.outer}-${example.inset}`}
                type="button"
                aria-pressed={selected}
                data-state={selected ? "on" : "off"}
                onClick={() => loadExample(example.outer, example.inset)}
                className="min-h-11 rounded-[var(--radius-lg)] border border-border bg-muted/35 px-3.5 py-3 text-left outline-none transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-strong-out)] hover:border-foreground/15 hover:bg-muted/65 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring data-[state=on]:border-foreground/25 data-[state=on]:bg-muted motion-reduce:transition-none"
              >
                <span className="block font-mono text-caption text-foreground">
                  {tokenLabel(exampleOuter.name)} − {tokenLabel(exampleInset.name)} ={" "}
                  {exampleInner ? tokenLabel(exampleInner.name) : exampleInnerValue === 0 ? "square" : `${exampleInnerValue}px`}
                </span>
                <span className="mt-1 block text-caption text-muted-foreground">
                  {exampleOuter.value} − {exampleInset.value} = {exampleInnerValue}px
                </span>
              </button>
            )
          })}
        </div>
      </DsSubSection>
    </DsPageSection>
  )
}
