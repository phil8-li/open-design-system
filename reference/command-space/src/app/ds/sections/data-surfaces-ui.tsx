"use client"

// Source-glyph atoms — the H lane's contribution to UI Primitives.
// Split out of sections/data-surfaces.tsx: workspace/source-glyph/**.

import { SourceMark } from "@/components/workspace/source-glyph/source-mark"
import { SourceStamp } from "@/components/workspace/source-glyph/source-stamp"
import { BrandTileGlyph } from "@/components/workspace/source-glyph/style-plate"
import { LogoMarkGlyph } from "@/components/workspace/source-glyph/style-monoline"
import type { SourceKind } from "@/components/workspace/source-glyph/catalog"

import { DsCanvas, DsSection, DsState, DsUnreachable } from "../ds-primitives"

const S = "ui"

// ---------------------------------------------------------------------------
// Source glyph fixtures
// ---------------------------------------------------------------------------

/**
 * Written out rather than derived from `Object.keys(SOURCE_META)`: the selector
 * contract forbids slugs that depend on map order. The `SourceKind[]` annotation
 * is the drift guard — a renamed kind fails the type-check here.
 */
const GLYPH_KINDS: SourceKind[] = [
  "google-doc",
  "google-sheet",
  "google-slides",
  "google-chat",
  "meeting-notes",
  "app-doc",
  "dashboard",
  "experiment",
  "diff",
  "app-artifact",
  "visualization",
  "wiki",
  "link",
]

export function DataSurfacesUiSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="source-glyph-brand-tile"
        matrix="H.21"
        title="BrandTileGlyph"
        note="One cell per SourceKind because the kind is the only real variant axis: SOURCE_META[kind].accent drives the mark colour. The plate itself is neutral — no border, GLYPH_PLATE_FILL (--secondary) fill from the shared owner in @/lib/glyph-plate — so the provider mark is the only thing that carries colour. Fourteen kinds are not fourteen distinct pictures, though — catalog.ts:72-95 gives app-doc and app-artifact the same violet accent and source-mark.tsx:148 routes both to AppDocMark, so that pair is one specimen photographed twice, by design. GLYPH_KINDS is written as a literal array (typed SourceKind[] so a catalog addition fails the build) rather than Object.keys(SOURCE_META), which would make slugs depend on map order."
        importPath="@/components/workspace/source-glyph/style-plate"
        composes={["ui/source-mark"]}
        anatomy={[
          {
            name: "Tile",
            required: true,
            description:
              "A square `size × size` grid box, `aria-hidden`, with `glyphPlateRadius(size)` — `max(4, round(size / 3))` — so the corner stays proportionate at every size. A third rather than the quarter it was until 2026-08-12: that put the 36px plate at 9, between rungs on the 8 / 12 / 16 / 20 / 24 corner ramp, and it read as a stray square next to the chips sharing its row. A third lands that plate on `--radius-md` (12). The formula lives in `@/lib/glyph-plate`, shared with every other list add-on plate.",
          },
          {
            name: "Fill",
            required: true,
            description:
              "A flat `--sem-background-secondary-weak` gray (`GLYPH_PLATE_FILL`, #f3f5f7) with no border — one rung lighter than the secondary button and the selected tab pill, which are things you press and earn a heavier grey. It cannot go lighter still: `-weakest` (#f8f9f9) is 3/255 off the row hover and dissolves under the cursor. Neutral rather than accent-tinted so a mixed list reads as one system instead of a logo wall — the accent survives only on the mark.",
          },
          {
            name: "Mark",
            required: true,
            description:
              "A `SourceMark` in a box at 64% of the tile, inheriting `color: accent` for the monoline kinds.",
          },
        ]}
        props={[
          {
            name: "kind",
            type: "SourceKind",
            required: true,
            description:
              "The only real variant axis — it selects the accent and the artwork in one step.",
          },
          {
            name: "size",
            type: "number",
            default: "20",
            description:
              "Pixel edge of the tile. The radius and the inner mark both scale from it, so this is the single sizing knob.",
          },
          {
            name: "className",
            type: "string",
            description: "Applied to the tile element.",
          },
        ]}
        theming={{
          vars: [
            {
              name: "--sem-background-secondary-weak",
              description:
                "The neutral gray plate the mark sits on, via GLYPH_PLATE_FILL. The plate's own rung — shared with the Chats index and stage-row plates, one step lighter than the secondary button, and frozen by npm run verify:glyph-plate.",
            },
          ],
        }}
        stateGroups={Object.fromEntries(GLYPH_KINDS.map((k) => [k, "kinds"]))}
        groupLabels={{ kinds: "Source kinds" }}
      >
        {GLYPH_KINDS.map((kind) => (
          <DsState key={kind} state={kind} drive="prop" width={64}>
            <DsCanvas>
              <BrandTileGlyph kind={kind} />
            </DsCanvas>
          </DsState>
        ))}
        <DsState
          state="size-14"
          drive="prop"
          width={64}
          note="The smallest tile is where the corner radius runs out of proportion and hits its floor, so it is the test of whether the silhouette still holds"
        >
          <DsCanvas>
            <BrandTileGlyph kind="google-doc" size={14} />
          </DsCanvas>
        </DsState>
        <DsState state="size-32" drive="prop" width={80}>
          <DsCanvas>
            <BrandTileGlyph kind="google-doc" size={32} />
          </DsCanvas>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="source-glyph-logo-mark"
        matrix="H.22"
        title="LogoMarkGlyph"
        note="Same fourteen kinds with no surrounding material: only the accent-coloured mark at 88% of the box, against whatever the host paints. Photographing both styles side by side is what lets the Figma lane diff plate-vs-monoline as component variants rather than as two components."
        importPath="@/components/workspace/source-glyph/style-monoline"
        composes={["ui/source-mark"]}
        anatomy={[
          {
            name: "Box",
            required: true,
            description:
              "A square `size × size` grid box, `aria-hidden`, with no border, radius or background — the host surface shows straight through.",
          },
          {
            name: "Mark",
            required: true,
            description:
              "A `SourceMark` at 88% of the box (versus the brand tile's 64%, which has to leave room for its plate), inheriting `color: SOURCE_META[kind].accent`.",
          },
        ]}
        props={[
          {
            name: "kind",
            type: "SourceKind",
            required: true,
            description: "Selects the accent and the artwork.",
          },
          {
            name: "size",
            type: "number",
            default: "20",
            description: "Pixel edge of the box; the mark is 88% of it.",
          },
          {
            name: "className",
            type: "string",
            description: "Applied to the box element.",
          },
        ]}
        stateGroups={Object.fromEntries(GLYPH_KINDS.map((k) => [k, "kinds"]))}
        groupLabels={{ kinds: "Source kinds" }}
      >
        {GLYPH_KINDS.map((kind) => (
          <DsState key={kind} state={kind} drive="prop" width={64}>
            <DsCanvas>
              <LogoMarkGlyph kind={kind} />
            </DsCanvas>
          </DsState>
        ))}
        <DsState state="size-14" drive="prop" width={64}>
          <DsCanvas>
            <LogoMarkGlyph kind="google-doc" size={14} />
          </DsCanvas>
        </DsState>
        <DsState state="size-32" drive="prop" width={80}>
          <DsCanvas>
            <LogoMarkGlyph kind="google-doc" size={32} />
          </DsCanvas>
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="source-mark"
        matrix="H.23"
        title="SourceMark"
        note="The artwork layer under both styles above, and the component that actually carries the fallback chain. NOTE FOR THE FIGMA LANE: the chain is not favicon → initial letter → globe. source-mark.tsx:138-149 routes seven kinds to hand-drawn brand SVGs (GoogleFileMark, GoogleChatMark, MeetingNotesMark, AppDocMark) and falls through to MonoMark, a lucide glyph looked up in MONO_ICONS, for the remaining six. There is no network fetch and therefore no favicon rung to fail. SourceMark has no size prop — it fills its parent — so each cell supplies a 24px scaffolding box; that box is the only styling this section adds."
        importPath="@/components/workspace/source-glyph/source-mark"
        anatomy={[
          {
            name: "Brand SVG",
            description:
              'Seven kinds resolve to a hand-drawn `svg` on a `0 0 24 24` viewBox: `GoogleFileMark` (doc / sheet / slides), `GoogleChatMark`, `MeetingNotesMark`, and `AppDocMark` for both `app-doc` and `app-artifact`. Each carries a `data-icon="Source/…"` name so the Figma encoder emits one published icon component instead of anonymous path soup on every repeat.',
          },
          {
            name: "MonoMark",
            description:
              "The fallback for the remaining kinds — a lucide glyph looked up in `MONO_ICONS`, painted from `currentColor`, so the enclosing style's accent is what colours it.",
          },
        ]}
        props={[
          {
            name: "kind",
            type: "SourceKind",
            required: true,
            description:
              "Selects the artwork. There is no network fetch anywhere in this chain and therefore no favicon rung that can fail.",
          },
          {
            name: "mode",
            type: '"brand" | "mono"',
            default: '"brand"',
            description:
              "`mono` skips the brand routing entirely and renders the lucide glyph for every kind, including the eight that have hand-drawn artwork.",
          },
        ]}
        stateGroups={{
          ...Object.fromEntries(GLYPH_KINDS.map((k) => [k, "kinds"])),
          "mono-override-google-doc": "part:mono-override",
          "mono-override-app-doc": "part:mono-override",
          "mono-override-link": "part:mono-override",
        }}
        groupLabels={{
          kinds: "Source kinds",
          "part:mono-override": "Monoline mode",
        }}
      >
        {GLYPH_KINDS.map((kind) => (
          <DsState key={kind} state={kind} drive="prop" width={56}>
            <DsCanvas>
              <span style={{ display: "grid", width: 24, height: 24 }}>
                <SourceMark kind={kind} />
              </span>
            </DsCanvas>
          </DsState>
        ))}
        <DsState
          state="mono-override-google-doc"
          drive="prop"
          width={56}
          note="A kind with bespoke artwork, forced to draw its plain stand-in instead — the only way to see the two layers disagree"
        >
          <DsCanvas>
            <span style={{ display: "grid", width: 24, height: 24 }}>
              <SourceMark kind="google-doc" mode="mono" />
            </span>
          </DsCanvas>
        </DsState>
        <DsState
          state="mono-override-app-doc"
          drive="prop"
          width={56}
          note="The one fallback mark carrying a second glyph, a sparkle pinned outside its own box; it matters for any frame that clips"
        >
          <DsCanvas>
            <span style={{ display: "grid", width: 24, height: 24 }}>
              <SourceMark kind="app-doc" mode="mono" />
            </span>
          </DsCanvas>
        </DsState>
        <DsState
          state="mono-override-link"
          drive="prop"
          width={56}
          note="A kind that had no bespoke artwork to begin with, so the override changes nothing"
        >
          <DsCanvas>
            <span style={{ display: "grid", width: 24, height: 24 }}>
              <SourceMark kind="link" mode="mono" />
            </span>
          </DsCanvas>
        </DsState>
        <DsUnreachable
          state="unknown-kind"
          reason="There is no unknown kind — the list is closed, and every member has a mark"
        />
      </DsSection>

      <DsSection
        surface={S}
        component="source-stamp"
        matrix="H.24"
        title="SourceStamp"
        note="The circular stamp shared by the core-memory ribbon and the details-view context card. Its size/borderWidth/fill props accept px numbers OR CSS length strings, and the stage card feeds them the --stage-source-* design-control vars; the css-var cell below proves the fallbacks (30px / 1px) match the deployed baseline, which is the property the component's own comment claims and /ds can now check."
        importPath="@/components/workspace/source-glyph/source-stamp"
        composes={["ui/source-mark"]}
        anatomy={[
          {
            name: "Container",
            required: true,
            description:
              "A `border-radius: 50%` grid box with `overflow: hidden`, so any overlay is clipped to the circle. `aria-hidden` — the stamp is never the accessible name.",
          },
          {
            name: "Border and fill",
            required: true,
            description:
              "The source's accent at 66% into `--border` for the ring, and at `fill` into `--card` for the interior. The ring is far stronger than the brand tile's 24%, which is what makes the stamp read as sealed rather than tinted.",
          },
          {
            name: "Overlay slot",
            description:
              "Caller-supplied node painted under the mark. Kept as a prop so the primitive carries no coupling to any parent `group/…` name — the core-memory ribbon uses it for its hover wash.",
          },
          {
            name: "Mark",
            required: true,
            description:
              "A `SourceMark` at 50% of the container, lifted to `z-index: 1` above the overlay.",
          },
        ]}
        props={[
          {
            name: "kind",
            type: "SourceKind",
            required: true,
            description: "Selects the accent and the artwork.",
          },
          {
            name: "size",
            type: "number | string",
            default: "30",
            description:
              "A number is treated as px; a string is used verbatim, so a caller can pass `var(--stage-source-size, 30px)` and stay live-tunable.",
          },
          {
            name: "borderWidth",
            type: "string",
            default: '"1px"',
            description: "Any CSS length, including a `var()` reference.",
          },
          {
            name: "fill",
            type: "string",
            default: '"5%"',
            description:
              "The accent percentage in the `color-mix` interior — a percentage string, not a colour.",
          },
          {
            name: "className",
            type: "string",
            description: "Applied to the container.",
          },
          {
            name: "overlay",
            type: "React.ReactNode",
            description:
              "Rendered inside the circle beneath the mark. Give it `pointer-events-none` unless it is meant to be a hit target.",
          },
        ]}
        theming={{
          vars: [
            {
              name: "--border",
              description: "Base the accent is mixed into for the ring.",
            },
            {
              name: "--card",
              description: "Base the accent is mixed into for the interior.",
            },
          ],
        }}
        stateGroups={{
          default: "kinds",
          "kind-app-artifact": "kinds",
          "kind-link": "kinds",
        }}
        groupLabels={{ kinds: "Source kinds" }}
        stateLabels={{
          default: "Google doc",
          "kind-app-artifact": "App artifact",
          "kind-link": "Link",
          "size-css-var": "Fallback",
          "border-2px": "2px border",
          "fill-0": "No fill",
          "fill-24": "24% fill",
        }}
      >
        <DsState state="default" drive="prop" width={72}>
          <DsCanvas>
            <SourceStamp kind="google-doc" />
          </DsCanvas>
        </DsState>
        <DsState state="kind-app-artifact" drive="prop" width={72}>
          <DsCanvas>
            <SourceStamp kind="app-artifact" />
          </DsCanvas>
        </DsState>
        <DsState
          state="kind-link"
          drive="prop"
          width={72}
          note="A plain stroke glyph inside the stamp is the worst case for optical size"
        >
          <DsCanvas>
            <SourceStamp kind="link" />
          </DsCanvas>
        </DsState>
        <DsState
          state="size-css-var"
          drive="css"
          width={72}
          note="Nothing publishes the variable here, so this is the 30px fallback; the cell exists to prove it matches the default above"
        >
          <DsCanvas>
            <SourceStamp
              kind="google-doc"
              size="var(--stage-source-size, 30px)"
            />
          </DsCanvas>
        </DsState>
        <DsState state="size-20" drive="prop" width={72}>
          <DsCanvas>
            <SourceStamp kind="google-doc" size={20} />
          </DsCanvas>
        </DsState>
        <DsState state="size-44" drive="prop" width={88}>
          <DsCanvas>
            <SourceStamp kind="google-doc" size={44} />
          </DsCanvas>
        </DsState>
        <DsState state="border-2px" drive="prop" width={72}>
          <DsCanvas>
            <SourceStamp kind="google-doc" borderWidth="2px" />
          </DsCanvas>
        </DsState>
        <DsState
          state="fill-0"
          drive="prop"
          width={72}
          note="The accent survives only in the border and the mark"
        >
          <DsCanvas>
            <SourceStamp kind="google-doc" fill="0%" />
          </DsCanvas>
        </DsState>
        <DsState state="fill-24" drive="prop" width={72}>
          <DsCanvas>
            <SourceStamp kind="google-doc" fill="24%" />
          </DsCanvas>
        </DsState>
        <DsState
          state="overlay"
          drive="prop"
          width={72}
          note="The caller-owned wash slot, staged with a stand-in — the point of the cell is that the circle clips it"
        >
          <DsCanvas>
            <SourceStamp
              kind="google-doc"
              overlay={
                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-[var(--sidebar-accent)]"
                />
              }
            />
          </DsCanvas>
        </DsState>
      </DsSection>

    </>
  )
}
