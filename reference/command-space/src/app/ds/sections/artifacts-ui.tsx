"use client"

// Artifact badges — the three chips the artifact system contributes to the
// shared primitive set. Each is a pure function of the card (or, for the kind
// badge, of the kind alone), so every cell below is `drive="prop"`.

import { reviewStates } from "@/lib/artifact-lifecycle"
import type { ReviewState, TemplateId } from "@/lib/cards"
import { ArtifactCategoryBadge, ArtifactCategoryIcon } from "@/components/workspace/artifact-category-badge"
import { ArtifactKindBadge } from "@/components/workspace/artifact-kind-badge"
import { ReviewStatePill } from "@/components/workspace/artifact-lifecycle-badge"

import { DsCanvas, DsSection, DsState } from "../ds-primitives"
import { analyticsArtifact, designArtifact, docArtifact } from "./artifacts-shared"

const S = "ui"

// Literal slug ↔ value tables. Written out at the call site (never derived from
// map order or an index) so a reordered enum can't silently rename a selector.
const CATEGORY_TEMPLATES = [
  ["strategy", "strategy"],
  ["prd", "prd"],
  ["uxr", "research-report"],
  ["design", "design-exploration"],
  ["analytics", "impact-readout"],
  ["task", "task"],
  ["experiment-automation", "experiment-plan"],
  ["meeting-source", "meeting"],
  ["document-fallback", "signal-scan"],
  ["design-feedback-review", "design-feedback"],
] as const satisfies readonly (readonly [string, TemplateId])[]

const REVIEW_STATE_IDS = [
  "draft",
  "in-review",
  "approved",
  "shipped",
  "archived",
] as const satisfies readonly ReviewState[]

export function ArtifactsUiSection() {
  return (
    <>
      {/* ------------------------------------------------------------------ */}
      <DsSection
        surface={S}
        component="artifact-category-badge"
        matrix="AR.3"
        title="ArtifactCategoryBadge — all nine categories"
        note="The category is derived from the card's template (artifact-lifecycle.ts:237), so each cell sets `template` on the same base card. `design-feedback` is the one special case: it presents as 'Review' rather than its mapped 'Design'."
        importPath="@/components/workspace/artifact-category-badge"
        composes={["ui/meta-badge"]}
        anatomy={[
          {
            name: "MetaBadge",
            required: true,
            description:
              "The whole badge is one `MetaBadge` — this file contributes only the glyph and the label. There is no wrapper of its own.",
          },
          {
            name: "leading glyph",
            required: true,
            description:
              "One lucide icon per category, drawn at `ICON_STROKE_QUIET` and sized by `iconStyle` (default `cardBandIconStyle`, 16px).",
          },
        ]}
        props={[
          { name: "card", type: "WorkspaceCard", required: true, description: "The category comes from `deriveLifecycle(card).template` first, then `deriveCategory(card)` — never from an explicit category prop." },
          { name: "className", type: "string", description: "Forwarded to MetaBadge's root." },
          { name: "labelClassName", type: "string", description: "Overrides the default uppercase eyebrow register. The details header uses it so the type matches the breadcrumb." },
          { name: "iconStyle", type: "React.CSSProperties", default: "cardBandIconStyle", description: "Overrides the card-band icon sizing. The details header passes the 14px `inline` size so the glyph matches the folder icon beside it." },
        ]}
      >
        {CATEGORY_TEMPLATES.map(([slug, template]) => (
          <DsState key={slug} state={slug} drive="prop">
            <DsCanvas padding={12}>
              <ArtifactCategoryBadge card={{ ...docArtifact, template }} />
            </DsCanvas>
          </DsState>
        ))}
        <DsState
          state="header-register"
          drive="prop"
          note="The details header's register: a sentence-case label and a smaller glyph, so the badge matches the breadcrumb beside it"
        >
          <DsCanvas padding={12}>
            <ArtifactCategoryBadge
              card={designArtifact}
              labelClassName="text-body-sm text-muted-foreground"
              iconStyle={{ width: 14, height: 14 }}
            />
          </DsCanvas>
        </DsState>
        <DsState state="icon-only" drive="prop">
          <DsCanvas padding={12}>
            <ArtifactCategoryIcon card={analyticsArtifact} />
          </DsCanvas>
        </DsState>
      </DsSection>

      {/* ------------------------------------------------------------------ */}
      <DsSection
        surface={S}
        component="artifact-kind-badge"
        matrix="AR.4"
        title="ArtifactKindBadge — the three render kinds"
        note="Driven by the `kind` prop directly, not by a card. This is the whole union."
        importPath="@/components/workspace/artifact-kind-badge"
        composes={["ui/meta-badge"]}
        anatomy={[
          {
            name: "MetaBadge",
            required: true,
            description:
              "One `MetaBadge`. The only thing this file adds is a three-entry `kindMeta` lookup for the glyph and the label.",
          },
          {
            name: "leading glyph",
            required: true,
            description:
              "`iconSize.action.class` at `ICON_STROKE_QUIET` — a step larger than the category badge's card-band glyph.",
          },
        ]}
        props={[
          { name: "kind", type: "ArtifactKind", required: true, description: '"document" | "design-prototype" | "analytics-dashboard". Indexed directly, so an unmapped value throws rather than degrading.' },
          { name: "className", type: "string", description: "Forwarded to MetaBadge's root." },
        ]}
      >
        <DsState state="document" drive="prop">
          <DsCanvas padding={12}>
            <ArtifactKindBadge kind="document" />
          </DsCanvas>
        </DsState>
        <DsState state="design-prototype" drive="prop">
          <DsCanvas padding={12}>
            <ArtifactKindBadge kind="design-prototype" />
          </DsCanvas>
        </DsState>
        <DsState state="analytics-dashboard" drive="prop">
          <DsCanvas padding={12}>
            <ArtifactKindBadge kind="analytics-dashboard" />
          </DsCanvas>
        </DsState>
      </DsSection>

      {/* ------------------------------------------------------------------ */}
      <DsSection
        surface={S}
        component="artifact-lifecycle-badge"
        matrix="AR.5"
        title="ReviewStatePill"
        note={`Every value in the enumeration: ${reviewStates.length} review states, each a hollow ring in the tone color, plus the undefined branch that returns null on an un-annotated card. The module used to ship two sibling chips — a stage chip and a template chip — that nothing rendered any more; they were deleted, so this pill is the module's whole surface and \`artifact-meta.tsx\` imports it alone.`}
        importPath="@/components/workspace/artifact-lifecycle-badge"
        composes={["ui/meta-badge"]}
        anatomy={[
          {
            name: "DotLabel",
            required: true,
            description:
              "The private shared body of the module's chips. One `MetaBadge` whose `leading` is a `size-1.5 rounded-full corner-round` span — `corner-round` opts the dot OUT of the app-wide squircle.",
          },
          {
            name: "dot",
            required: true,
            description:
              "A `border: 1.5px solid` in the tone colour with the centre left empty. It reads as a ring rather than a filled disc because it used to share a row with a filled-dot stage chip whose accent could land on the same hue — shape, not colour, was what separated a stage from a review state. Those chips are gone; the ring stays, because it is the shape every capture of this label records.",
          },
        ]}
        props={[
          { name: "state", type: 'WorkspaceCard["reviewState"] | undefined', required: true, description: "`undefined` returns null. Colored by `reviewToneColor[meta.tone]` and always drawn as a ring." },
          { name: "className", type: "string", description: "Forwarded to MetaBadge's root." },
        ]}
      >
        {REVIEW_STATE_IDS.map((state) => (
          <DsState key={state} state={`review-${state}`} drive="prop">
            <DsCanvas padding={12}>
              <ReviewStatePill state={state} />
            </DsCanvas>
          </DsState>
        ))}
        <DsState
          state="review-undefined"
          drive="prop"
          note="An artifact with no review state draws no pill at all"
        >
          <DsCanvas padding={12}>
            <ReviewStatePill state={undefined} />
          </DsCanvas>
        </DsState>
      </DsSection>
    </>
  )
}
