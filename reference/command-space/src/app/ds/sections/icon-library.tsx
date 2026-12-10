"use client"
import { isMergedIcon, mergedIconDrawings } from "@/components/icons/merged-icon-drawings"
import { IconReviewProvider, IconReviewControls } from "./icon-review-controls"
import type { ReactNode } from "react"
import { PaperPlaneIcon, PaperPlaneFilledIcon } from "@/components/icons/paper-plane-icons"
import { firstPartyIconProvenance, type FirstPartyIconRecord } from "@/components/icons/first-party-provenance"
import { ContentQuoteIcon, CornerRadiusIcon, EasingCurveIcon, IconKeylineIcon, SpacingGapIcon, ThemeContrastIcon, TypeScaleIcon, UiTextScaleIcon, ViewportResizeIcon } from "@/components/icons/foundation-icons"
import { iconManifest } from "@/components/icons/icon-manifest"
import { OverviewGridIcon } from "@/components/icons/overview-grid-icon"
import { InvitePersonIcon } from "@/components/icons/invite-person-icon"
import { SignInDoorIcon } from "@/components/icons/sign-in-door-icon"
import * as LibraryIcons from "@/components/icons/lucide-compat"
import type { LucideIcon } from "@/components/icons/lucide-compat"
import { PanelLeftGlyph, PanelRightGlyph } from "@/components/icons/panel-glyph"
import { PinGlyph } from "@/components/icons/pin-glyph"
import { SlidersIcon } from "@/components/icons/sliders-icons"
import { VoiceIcon } from "@/components/icons/voice-icons"
import { ProjectGlyph } from "@/components/workspace/project-glyph"
import { FolderIcon, FolderGlyph } from "@/components/workspace/folder-icon"
import type { SourceKind } from "@/components/workspace/source-glyph/catalog"
import { SourceMark } from "@/components/workspace/source-glyph/source-mark"
import { formatCountOf } from "@/lib/content"
import { iconSize } from "@/lib/icon-tokens"
import { DsCode } from "../ds-docs"
import { DsSubSection } from "../ds-page-section"
import { DS_BODY } from "../ds-type"
import { createIcon, type IconComponent } from "@/components/icons/icon"
import { ThemedAppIcon } from "@/components/icons/themed-app-icon"
import { MacAppDownloadIcon } from "@/components/icons/mac-app-download-icon"
import { DisclosureTriangle } from "@/components/workspace/workspace-nav"
import type { LicensedProposal } from "./licensed-proposal-nodes"
import { retainedLicensedProposals } from "./retained-licensed-proposals"
import { retainedIconProposals, retainedProductProposals } from "./retained-icon-proposals"

const PROPOSALS: Record<string, IconComponent> = Object.fromEntries(
  Object.entries({ ...retainedIconProposals, ...retainedProductProposals }).map(([name, nodes]) =>
    [name, createIcon(`Proposal/${name}`, { nodes, rootFill: "none", rootStroke: "currentColor",
      ...(["ThumbsUp", "ThumbsDown"].includes(name) ? { compactNodes: nodes.map(([tag, attrs, children]) => [tag, attrs, children?.slice(0, 1)] as const) } : {}),
    })]),
)
const GLYPHS = LibraryIcons as unknown as Record<string, LucideIcon | undefined>
const SOURCE_LABEL = { lucide: "Lucide", authored: "Authored", retained: "Retained", service: "Service mark" } as const

const FIRST_PARTY_SPECIMEN: Record<string, () => ReactNode> = {
  SharedSpace: () => <ThemedAppIcon width={iconSize.feature.px} height={iconSize.feature.px} />,
  MacAppDownload: () => <MacAppDownloadIcon className="size-6" />,
  DisclosureCaret: () => <DisclosureTriangle open={false} />,
  PaperPlane: () => <PaperPlaneIcon size={iconSize.feature.px} className="text-foreground" />,
  PaperPlaneFilled: () => (
    <PaperPlaneFilledIcon size={iconSize.feature.px} className="text-foreground" />
  ),
  Microphone: () => <VoiceIcon size={iconSize.feature.px} className="text-foreground" />,
  WorkspaceFolder: () => <FolderGlyph width={iconSize.feature.px} height={iconSize.feature.px} />,
  ProjectCommand: () => <ProjectGlyph size="feature" className="text-foreground" />,
  FolderOpen: () => <FolderIcon open size="feature" className="text-foreground" />,
  OverviewGrid: () => (
    <OverviewGridIcon size={iconSize.feature.px} className="text-foreground" />
  ),
  Sliders: () => <SlidersIcon size={iconSize.feature.px} className="text-foreground" />,
  InvitePerson: () => <InvitePersonIcon size={iconSize.feature.px} className="text-foreground" />,
  SignInDoor: () => <SignInDoorIcon size={iconSize.feature.px} className="text-foreground" />,
  // The nine /ds Foundations marks. They are drawn at `feature` here and read at
  // `action` in the nav, which is the size their ink budget was settled at — see
  // the header of foundation-icons.tsx.
  ThemeContrast: () => <ThemeContrastIcon size={iconSize.feature.px} className="text-foreground" />,
  SpacingGap: () => <SpacingGapIcon size={iconSize.feature.px} className="text-foreground" />,
  CornerRadius: () => <CornerRadiusIcon size={iconSize.feature.px} className="text-foreground" />,
  TypeScale: () => <TypeScaleIcon size={iconSize.feature.px} className="text-foreground" />,
  UiTextScale: () => <UiTextScaleIcon size={iconSize.feature.px} className="text-foreground" />,
  IconKeyline: () => <IconKeylineIcon size={iconSize.feature.px} className="text-foreground" />,
  EasingCurve: () => <EasingCurveIcon size={iconSize.feature.px} className="text-foreground" />,
  ViewportResize: () => <ViewportResizeIcon size={iconSize.feature.px} className="text-foreground" />,
  ContentQuote: () => <ContentQuoteIcon size={iconSize.feature.px} className="text-foreground" />,
}

/** The drawing itself, or null when this repo exports no way to draw it. */
function firstPartySpecimen(record: FirstPartyIconRecord): ReactNode {
  if (record.concept.startsWith("Source/")) {
    const kind = record.concept.slice("Source/".length) as SourceKind
    // SourceMark inks to `size-full`, so the box is the caller's to declare —
    // inline px off the scale, the same as every other specimen on this page.
    return (
      <span
        className="block"
        style={{ width: iconSize.feature.px, height: iconSize.feature.px }}
      >
        <SourceMark kind={kind} />
      </span>
    )
  }
  return FIRST_PARTY_SPECIMEN[record.concept]?.() ?? null
}

type Specimen = { id: string; concept: string; source: keyof typeof SOURCE_LABEL; glyph: ReactNode; note: string }
const GRID = "grid grid-cols-1 gap-4 py-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"

const COMPACT_GLYPHS: Record<string, ReturnType<typeof createIcon>> = Object.fromEntries(
  ["ThumbsUp", "ThumbsDown", "Star"].map(name => [name, createIcon(name, mergedIconDrawings[name])]),
)

function IconTile({ item }: { item: Specimen }) {
  const licensed: LicensedProposal | undefined = retainedLicensedProposals[item.concept as keyof typeof retainedLicensedProposals]
  const Compact = COMPACT_GLYPHS[item.concept]
  const Proposal = item.source === "retained" ? PROPOSALS[item.concept] : undefined
  return <li data-icon-concept={item.id} className="flex min-w-0 flex-col gap-3 rounded-lg border border-input p-4">
    <div className={Proposal ? "grid grid-cols-2 gap-4" : "flex justify-center"}>
      <div className="flex min-h-16 flex-col items-center justify-center gap-2" data-icon-original>
        {item.glyph}
        {Proposal && <span className="text-caption text-muted-foreground">Original</span>}
      </div>
      {Proposal && <div className="flex min-h-16 flex-col items-center justify-center gap-2" data-icon-proposal>
        <Proposal size={iconSize.feature.px} />
        <span className="text-caption text-muted-foreground">Replacement</span>
      </div>}
    </div>
    <span className="break-words text-center text-sm font-medium">{item.concept}</span>
    <details className="text-caption text-muted-foreground">
      <summary className="cursor-pointer">Source and exports</summary>
      <p className="break-words pt-2">{item.note}</p>
      {Proposal && licensed && <p className="break-words pt-2">{licensed.redrawnNodes ? "Replacement: authored geometric redraw. " : "Replacement: adapted licensed geometry. "}Source reference: Lucide {licensed.version}, {licensed.icon}. ISC / Feather MIT notices in <DsCode>icons/LICENSE.lucide.txt</DsCode>.</p>}
    </details>
    {Compact && item.concept === "Star" && <div className="flex items-center justify-center gap-2 text-caption text-muted-foreground"><Compact size={iconSize.feature.px} fill="currentColor" className="text-foreground" /><span>Filled</span></div>}
    {Compact && item.concept !== "Star" && <div className="flex items-center justify-center gap-2 text-caption text-muted-foreground"><Compact size={iconSize.action.px} className="text-foreground" /><span>Compact · 16 px</span></div>}
    {process.env.NODE_ENV === "development" && Proposal && <IconReviewControls concept={item.concept} />}
  </li>
}

export function IconLibrarySection() {
  return process.env.NODE_ENV === "development" ? <IconReviewProvider><IconLibraryContent /></IconReviewProvider> : <IconLibraryContent />
}

function IconLibraryContent() {
  const specimens: Specimen[] = [
    ...iconManifest.map(record => {
      const Glyph = GLYPHS[record.exportNames[0]]
      return { id: `library/${record.concept}`, concept: record.concept, source: record.source,
        glyph: Glyph ? <Glyph size={iconSize.feature.px} /> : <span>Missing export</span>,
        note: `${SOURCE_LABEL[record.source]}. Exports: ${record.exportNames.join(", ")}` }
    }),
    ...firstPartyIconProvenance.map(record => ({ id: `product/${record.concept}`, concept: record.concept,
      source: record.source, glyph: firstPartySpecimen(record), note: `${record.owner}. ${record.note}` })),
  ]
  return <>
    <p className={DS_BODY}>Browse {formatCountOf(specimens.length, "registered icon")}. Accepted replacements are now used by the app; remaining proposals are grouped below for review.</p>
    <p className={`pt-2 ${DS_BODY}`}>Only Needs review shows original and replacement pairs. These proposals are not merged yet. Lucide notices are in <DsCode>icons/LICENSE.lucide.txt</DsCode>.</p>
    {([
      ["retained", "Needs review", "Original on the left, revised proposal on the right. Accept or comment on these remaining icons."],
      ["merged", "Accepted and merged", "Your accepted replacements, now integrated into the shared icon library."],
      ["lucide", "Lucide icons", "Licensed upstream drawings and documented adaptations."],
      ["authored", "Authored product marks", "Drawings owned by the product’s registered source files."],
      ["service", "Service marks", "Identity marks for external services."],
    ] as const).map(([source, title, description]) => {
      const group = specimens.filter(item => source === "merged" ? isMergedIcon(item.concept) : item.source === source && !isMergedIcon(item.concept))
      return <DsSubSection key={source} id={`tokens-icons-${source}`} title={title} description={`${formatCountOf(group.length, "icon")}. ${description}`}>
        <ul aria-label={title} className={GRID} data-icon-group={source}>
          {group.map(item => <IconTile key={item.id} item={item} />)}
        </ul>
      </DsSubSection>
    })}
    <DsSubSection id="tokens-icons-wrappers" title="Control states" description="Panel controls fill the active pane. Pins keep the same angle and switch between outline and fill.">
      <ul className={GRID} aria-label="Control states">
        {[
          { key: "left-closed", label: "Left, closed", Wrapper: PanelLeftGlyph, open: false },
          { key: "left-open", label: "Left, open", Wrapper: PanelLeftGlyph, open: true },
          { key: "right-closed", label: "Right, closed", Wrapper: PanelRightGlyph, open: false },
          { key: "right-open", label: "Right, open", Wrapper: PanelRightGlyph, open: true },
        ].map(({ key, label, Wrapper, open }) => <li key={key} className="flex flex-col items-center gap-2 rounded-lg border border-input p-4"><Wrapper open={open} size={iconSize.feature.px} /><span className="text-caption">{label}</span></li>)}
        {[false, true].map(pinned => <li key={String(pinned)} className="flex flex-col items-center gap-2 rounded-lg border border-input p-4"><PinGlyph pinned={pinned} size={iconSize.feature.px} /><span className="text-caption">{pinned ? "Pinned" : "Unpinned"}</span></li>)}
      </ul>
    </DsSubSection>
  </>
}
