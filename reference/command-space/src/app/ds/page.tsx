// Getting started — the front door for the local design-system reference.
// getting-started.
//
// The providers and the client-only boundary live in layout.tsx now, so this
// page is prose plus counts read from the generated registry. Nothing here is
// hand-typed that the nav also states, which is why the two cannot disagree.
//
// The parent layout exports `instant = false`: this client-owned documentation
// shell intentionally cannot provide a server-rendered instant segment.

import Link from "next/link"
import * as React from "react"

import { themePickerPages } from "@/lib/workspace-theme-picker-presets"

import { DS_CONSOLIDATION_CLUSTERS, DS_CONSOLIDATION_COUNT } from "./ds-consolidation-clusters"
import { DS_FOUNDATIONS, DsDocsIntro } from "./ds-docs"
import { DsComponentLibrary } from "./ds-component-library"
import { DsPageSection, DsSubSection } from "./ds-page-section"
import { dsFoundationHref } from "./ds-routes"
import { DS_BODY_RUN } from "./ds-type"
import { DsReviewOverview } from "./ds-review-overview"

// DsClientLayout waits for browser-owned specimen state before revealing this
// page, so the page is deliberately absent from the server-rendered segment.
// Next requires the opt-out on the dropped page itself, not only its layout.
export const metadata = { title: "Design system" }

export const instant = false

function StartCard({
  href,
  eyebrow,
  title,
  children,
}: {
  href: string
  eyebrow: string
  title: string
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      className="flex flex-col rounded-xl border border-border bg-card px-4 py-3.5 hover:border-input"
    >
      <span className="pb-1 font-mono text-badge tracking-[0.12em] text-neutral-400 dark:text-neutral-500 uppercase">
        {eyebrow}
      </span>
      <span className="text-body-sm font-semibold text-foreground">{title}</span>
      <span className="pt-1 text-caption leading-5 text-muted-foreground">{children}</span>
    </Link>
  )
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-badge text-primary-foreground">
        {n}
      </span>
      <span className={DS_BODY_RUN}>
        <span className="font-semibold text-foreground">{title}</span>. {children}
      </span>
    </li>
  )
}

function ThemeBanner() {
  return (
    <Link
      href={dsFoundationHref("tokens-theme")}
      className="mt-6 flex items-center gap-4 rounded-xl border border-border bg-card px-5 py-4 hover:border-input"
    >
      <span aria-hidden className="flex shrink-0 gap-1.5">
        {themePickerPages[0].colors.slice(1, 4).map((color) => (
          <span
            key={color}
            className="size-7 rounded-full border border-border"
            style={{ backgroundColor: color }}
          />
        ))}
      </span>
      <span className="min-w-0">
        <span className="block text-body-sm font-semibold text-foreground">Theme</span>
        <span className="block pt-1 text-caption leading-5 text-muted-foreground">
          Choose colors, intensity, and texture.
        </span>
      </span>
    </Link>
  )
}

export default function DsGettingStartedPage() {
  return (
    <div className="pb-24">
      <DsDocsIntro />
      <DsComponentLibrary />
      <DsReviewOverview />

      <DsPageSection id="ds-start-here" title="Start here" collapsible>
        {/* Two rulebook cards, plus a dev-only third for the chat restyle study (it
            sits alone on the second row, which is accepted because it is dev
            only). They are no longer three front doors onto the same
            component library. "Browse the library" went with the category index
            it pointed at — the Surfaces grid below and the panel's own component
            tree are the two cuts that remain — and "Full matrix" went because
            /ds/all is the CAPTURE surface rather than something to read: it
            still exists for capture-ds-tree.mjs and is deliberately unlisted.
            That collapses the old argument for keeping Content design out of the
            grid, which was that it is not a sibling of a library front door;
            what is left here are the two rulebooks, so it belongs in. */}
        <div className="grid gap-3 sm:grid-cols-2">
          <StartCard href="/ds/content" eyebrow="Words" title="Content design">
            The app’s words, labels, and writing style.
          </StartCard>
          <StartCard href="/ds/consolidation" eyebrow="Consistency" title="Consolidation">
            {DS_CONSOLIDATION_CLUSTERS.length} reviews covering {DS_CONSOLIDATION_COUNT} related components.
          </StartCard>
          {/* Dev only, like the study itself: production returns not found for the route. */}
          {process.env.NODE_ENV === "development" ? (
            <StartCard href="/ds/studies/team-states" eyebrow="Workbench" title="Team panel states">
              Inspect one roster or access state at a time.
            </StartCard>
          ) : null}
          {process.env.NODE_ENV === "development" ? (
            <StartCard href="/ds/studies/chat-bubbles" eyebrow="Study" title="Chat restyle">
              The chat bubbles, composer and voice row, before and after.
            </StartCard>
          ) : null}
        </div>
        <ThemeBanner />
      </DsPageSection>

      <DsPageSection
        id="ds-how-to-read-a-component-page"
        title="How to read a component page"
        description={
          <>
            Three views of each component.
          </>
        }
        collapsible
      >
        {/*
          Three entries, not six. The page used to be one column and this list
          named its blocks in render order; it is now Design / Code /
          Accessibility, and a reader who counts six headings on a page that
          shows three tabs stops trusting the rest of the sentence. The blocks
          are still named — they moved inside the tab that owns them.
        */}
        <ol className="flex max-w-3xl flex-col gap-2.5">
          <Step n={1} title="Design">
            Compare styles and states.
          </Step>
          <Step n={2} title="Code">
            Find source files, options, and implementation notes.
          </Step>
          <Step n={3} title="Accessibility">
            Check keyboard use, focus, and screen-reader support.
          </Step>
        </ol>
      </DsPageSection>

      {/* This grid IS the foundations index. There used to be a page at
          /ds/foundations that stacked every family into one document as well;
          it is gone, and the two things worth keeping off it — where the values
          come from, and what using one looks like — are here, where somebody
          who has not used a token yet is actually reading. */}
      {/* Not `ds-foundations` — that id belongs to `FoundationsSection`'s own
          wrapper (sections/foundations.tsx), and the fold store keys on the
          section id ALONE so that one section folded anywhere stays folded
          everywhere. Two different things answering to one id would make
          folding this link grid fold the token-family document too. */}
      <DsPageSection
        id="ds-foundations-index"
        title="Foundations"
        description={
          <>
            Shared colors, spacing, type, and motion.
          </>
        }
        collapsible
      >
        <div className="grid grid-cols-4 gap-2">
          {DS_FOUNDATIONS.map((f) => (
            <Link
              key={f.id}
              href={dsFoundationHref(f.id)}
              className="rounded-lg border border-border px-3 py-2 text-caption text-foreground hover:border-input"
            >
              {f.title}
            </Link>
          ))}
        </div>
        <DsSubSection
          title="Using one"
          description="Tokens are referenced by name. A raw value in a component is drift, not a shortcut."
        >
          <pre className="mt-3 max-w-3xl overflow-x-auto rounded-lg bg-neutral-900 p-4 font-mono text-caption leading-5 text-neutral-100">
            {`// Colour — the Tailwind theme maps every --sem-* / --base-* token
<div className="bg-card text-foreground border-border" />

// Colour, where no utility exists
<div style={{ background: "var(--sem-background-elevated)" }} />

// Radius — the ladder, never a magic number
<div className="rounded-xl" />           // --radius-xl

// Typography — reading scale by style, chrome by role
<h1 className="text-[length:var(--type-display-size)]" />
<span className="text-caption" />

// Icons — size is inline px from the six-step scale, never a size class
<Search size={16} />

// Motion — springs by name from src/lib/motion-tokens.ts
<motion.div transition={motionTokens.calm} />`}
          </pre>
        </DsSubSection>
      </DsPageSection>
    </div>
  )
}
