"use client"

// Reproduces the CSS-custom-property environment that `ProjectShell` publishes
// at runtime. Without this, /ds would render every component against `var()`
// FALLBACKS, which the state matrices explicitly call out as "visibly wrong"
// versus the values the running app paints (e.g. --stage-row-title-size 14px
// fallback vs 16px shipped; --stage-source-size 30px vs 44px; --dash-length 4px
// vs 8px; --sidebar-accent unresolved vs the content-canvas fill).
//
// Two mechanisms:
//   1. `useStageListControls()` — the REAL publisher for the live `--stage-*`
//      and `--dash-*` vars. Called, not reimplemented.
//   2. A small effect mirroring ProjectShell's own publishers of
//      `--content-canvas-*` and a few other root variables. Those blocks
//      live inside ProjectShell's body and are not extractable without editing
//      `src/components/**`, which is out of scope here. Values are read from
//      DESIGN_DEFAULTS so they track the same source of truth the shell
//      uses, rather than being retyped as literals.

import * as React from "react"

import { DESIGN_DEFAULTS } from "@/lib/design-defaults"
import { useResolvedAppearance } from "@/lib/use-appearance"
import { useStageListControls } from "@/lib/use-stage-list-controls"

function num(section: string, key: string, fallback: number): number {
  const value = DESIGN_DEFAULTS[section]?.[key]
  return typeof value === "number" ? value : fallback
}

function str(section: string, key: string, fallback: string): string {
  const value = DESIGN_DEFAULTS[section]?.[key]
  return typeof value === "string" ? value : fallback
}

// `contrastForeground` is a shell-local helper; the shipped canvas is #ffffff so
// the resolved foreground is the dark ink token. Hardcoding the pair here would
// drift, so derive the same way the shell does for the two shipped canvases.
function contrastForeground(hex: string): string {
  const value = hex.replace("#", "")
  if (value.length !== 6) return "#0c1014"
  const r = parseInt(value.slice(0, 2), 16)
  const g = parseInt(value.slice(2, 4), 16)
  const b = parseInt(value.slice(4, 6), 16)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.55 ? "#0c1014" : "#ffffff"
}

export function DsEnvironment() {
  // Publishes the live `--stage-*` and `--dash-*` properties through the real
  // hook. (The retired stage-card grid's values are inlined at its readers.)
  useStageListControls()

  // Every design-control colour in this mirror is a LIGHT literal (#ffffff canvas,
  // #ffffff card ground, #000000 hairline), and an inline write on <html>
  // outranks `.dark`. So in dark they publish nothing and the stylesheet
  // answers — the same rule the shell now obeys through `useLightTunedCssVars`,
  // which is why the two mirrors still agree.
  //
  // Read through the one owner. This deliberately does NOT re-derive the
  // appearance from storage or the media query: the component is mounted behind
  // `ssr: false`, and the hook's snapshot reads what the pre-paint script
  // already applied, so frame one is correct without racing it.
  const light = useResolvedAppearance() !== "dark"

  // Hold the landing position while the specimens settle.
  //
  // Several components reveal themselves on mount — a composer focuses its
  // textarea, a left panel scrolls its selected row into view. Each is correct
  // when the component owns the page. Here two hundred of them mount at once and
  // whichever settles last parks a fresh load ~146,000px down a 410,000px page,
  // on nothing in particular. The specimen-matrix flag disarms the ones we own
  // (src/lib/specimen-matrix.ts); this catches the rest without asking every
  // component to know it is a specimen.
  //
  // Bounded, and any real gesture ends it immediately, so it can never fight the
  // reader — including a nav click, which starts with a pointerdown.
  React.useEffect(() => {
    const hash = window.location.hash
    const target = /^#[A-Za-z][\w-]*$/.test(hash)
      ? document.querySelector(hash)
      : null
    const gestures = ["wheel", "keydown", "pointerdown", "touchstart"] as const

    let released = false
    const release = () => {
      released = true
      for (const gesture of gestures) window.removeEventListener(gesture, release)
    }
    for (const gesture of gestures) {
      window.addEventListener(gesture, release, { passive: true })
    }

    // An interval rather than a rAF loop: the capture harness drives this page in
    // a window that is often occluded, and rAF is throttled to nothing there.
    // WHICH BOX TO HOLD. `window.scrollY` and `window.scrollTo` were the whole
    // of this hold, and on a reading route they now address a document that does
    // not scroll: the canvas card owns the scrollport (see WHICH BOX SCROLLS in
    // ds-chrome.tsx), so `scrollY` reads 0 forever and `scrollTo` is a no-op.
    // The hold would still be here, still ticking thirty times, holding nothing
    // — and both things it exists to prevent would come back: a specimen that
    // reveals itself on mount would park the scrollport on itself with nothing
    // to pull it back, and a hash deep-link would land nowhere, because the
    // shell is `ssr: false` and the browser's own fragment scroll fires before
    // the target exists. The scrollport MARKS itself rather than being
    // re-derived here — one owner decides which box scrolls and this reads its
    // decision off the DOM. No marker means `/ds/all`, the capture surface,
    // which still scrolls the document.
    const port = document.querySelector<HTMLElement>("[data-ds-scrollport]")
    const top = () => (port ? port.scrollTop : window.scrollY)
    // What a target's viewport rect is measured FROM: the document's origin is
    // 0, a scrollport's is its own top edge — below the card's 12px inset and
    // below the header band.
    const originTop = () => (port ? port.getBoundingClientRect().top : 0)
    const hold = (y: number) => {
      if (port) port.scrollTop = y
      else window.scrollTo(0, y)
    }

    const deadline = performance.now() + 1500
    const timer = window.setInterval(() => {
      const wanted = target
        ? target.getBoundingClientRect().top - originTop() + top() - 16
        : 0
      if (Math.abs(top() - wanted) > 2) hold(wanted)
      if (released || performance.now() > deadline) window.clearInterval(timer)
    }, 50)

    return () => {
      window.clearInterval(timer)
      release()
    }
  }, [])

  React.useEffect(() => {
    const root = document.documentElement
    // `light ? set : remove`, the shape every colour below repeats.
    const paint = (name: string, value: string) => {
      if (light) root.style.setProperty(name, value)
      else root.style.removeProperty(name)
    }

    const canvas = str("Content canvas", "color", "#ffffff")
    paint("--content-canvas-bg", canvas)
    // Appearance-agnostic by construction: it contrasts against whatever canvas
    // colour was just set, so it needs no dark branch of its own.
    paint("--content-canvas-foreground", contrastForeground(canvas))
    root.style.setProperty(
      "--content-canvas-radius",
      `${num("Content canvas", "corner radius", 20)}px`
    )

    // Mirrors ProjectShell's `--tab-*` publisher. TabStrip reads these with its own
    // fallbacks (md 13/2, sm 12.5/2), and the shipped design defaults are md 14/3
    // and sm 12/3 — so omitting them did not leave tabs unstyled, it left them
    // quietly a pixel small with a thinner rule, on every surface that uses the
    // shared primitive. That is exactly the class of drift this file exists to
    // prevent.
    // Only the sm text size is still a design control; the md register and
    // both underlines are drawn by /ds specimens alone, so they are pinned at
    // the values they last shipped with.
    root.style.setProperty("--tab-md-text", "14px")
    root.style.setProperty("--tab-md-underline", "3px")
    root.style.setProperty("--tab-sm-text", `${num("Tab sizes", "popover text", 12.5)}px`)
    root.style.setProperty("--tab-sm-underline", "3px")

    // Mirrors ProjectShell's `--right-panel-px` / `--right-panel-py` publisher
    // (project-shell.tsx). ONE horizontal value is shared by the panel's header
    // and its body so the tabs and the body text start on one line — the reason
    // the var exists at all. The shipped snapshot is 24, against a 20px fallback,
    // so leaving these unpublished put every /ds panel gutter 4px tight and the
    // docs chrome 4px out from the product it frames.
    root.style.setProperty(
      "--right-panel-px",
      `${num("Right panel padding", "x", 20)}px`
    )
    root.style.setProperty(
      "--right-panel-py",
      `${num("Right panel padding", "y", 24)}px`
    )

    // The compact composition's legend metrics are /ds-only (their design
    // controls were retired on 2026-10-05), so they are pinned at their last
    // shipped values; the row hover is still a live control. The ring size is
    // inlined at the specimen (44px).
    root.style.setProperty("--comp-legend-size", "12.5px")
    root.style.setProperty("--comp-legend-gap", "6px")
    root.style.setProperty("--comp-row-hover", `${num("Analytics style", "row hover", 0.05)}`)
    // The reader title↔chart gap, read by card-reader.tsx as
    // `calc(32px + var(--analytics-title-gap, 0px))`.
    root.style.setProperty("--analytics-title-gap", `${num("Analytics style", "chartTitleGap", 0)}px`)

  }, [light])

  return null
}
