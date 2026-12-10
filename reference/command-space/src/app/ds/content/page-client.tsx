"use client"

// The content design index: the rules that decide what a string in this
// product says, gathered where someone about to write one will look.
//
// A documentation page, not a surface: it declares no `DsSurface` and no
// `const S`, and so never enters the section registry that
// `build-ds-nav-registry.mjs` generates or the corpus `/ds/all` captures. Same
// shape as /ds/consolidation, for the same reason.
//
// WHY IT DRAWS RATHER THAN STATES
//
// `ds-content-design.ts` owns the rule text, the grouping and the enforcement
// tally, exactly the way `ds-consolidation-clusters.ts` owns cluster membership.
// Nothing on this page is hand-typed from it — not a rule, not a count, not a
// tally — because three surfaces already state the same list (this page, the
// gate at `scripts/verify-content-design.mjs`, and the skill an agent loads),
// and a fourth hand-kept copy is the drift the data file exists to close. The
// long-form product guidance is
// `docs/content-design/README.md`; that document explains, this page indexes.
//
// WHY SECTION 7 IS RENDERED AND NOT TRANSCRIBED
//
// The numbers/dates/lookbacks section is the one half of the guideline with
// exact right answers, and `src/lib/content/` already owns them. A transcribed
// ladder here would be a second derivation of the very fact CD-20 forbids, and
// it would go stale the first time a tier moved. So the ladder below is the
// FORMATTERS' OWN OUTPUT, called at render.
//
// `NOW` is a fixed instant rather than `Date.now()`. A page whose text changes
// between two renders cannot be diffed, cannot be captured, and — since every
// lookback example would tick — would be a hydration mismatch anywhere this
// route is ever server-rendered. It is built with the local-time constructor so
// the dates and clock times below read the same in every timezone.
//
// THREE DATA FILES, THREE FACTS
//
// `ds-content-design.ts` owns the rules. `ds-content-sources.ts` owns where
// each rule came from and which of the handed-over sources could be opened.
// `ds-content-skill.ts` owns the skill's procedure, mirrored byte for byte from
// SKILL.md and compared by the gate. They are separate because they go stale on
// different days: a rule can be reworded without its provenance moving, and a
// source can become reachable without a rule changing.
//
// The server page owns route-segment configuration.

import {
  formatClockTime,
  formatLookback,
  formatQuantity,
  formatTimestamp,
} from "@/lib/content"

import {
  DS_CONTENT_BY_ENFORCEMENT,
  DS_CONTENT_GROUPS,
  DS_CONTENT_RULE_COUNT,
  type DsContentEnforcement,
  type DsContentGroup,
  type DsContentRule,
} from "../ds-content-design"
import {
  DS_CONTENT_SKILL_ENTRY,
  DS_CONTENT_SKILL_LIMITS,
  DS_CONTENT_SKILL_STEPS,
} from "../ds-content-skill"
import {
  DS_CONTENT_HOUSE_SECTIONS,
  DS_CONTENT_SOURCES,
  DS_CONTENT_SOURCE_TALLY,
  type DsContentSource,
} from "../ds-content-sources"
import { DsCode, DsProse } from "../ds-docs"
import { DsPageSection, DsPageTitle, DsSubSection } from "../ds-page-section"
import { DS_BODY, DS_BODY_MONO, DS_BODY_RUN, DS_BODY_STRONG } from "../ds-type"

// ---------------------------------------------------------------------------
// Enforcement tally
// ---------------------------------------------------------------------------

/**
 * The three answers to "what holds this rule", in the order the tally reads.
 *
 * Keys of `DS_CONTENT_BY_ENFORCEMENT`, declared here only for ORDER and for the
 * sentence under each number. The numbers themselves stay in the data file.
 */
const ENFORCEMENT_ORDER = ["gate", "test", "judgment"] as const

type DsContentEnforcementSlot = (typeof ENFORCEMENT_ORDER)[number]

const ENFORCEMENT_BLURB: Record<DsContentEnforcementSlot, string> = {
  gate: "A check in `verify:content-design`, over the copy this product ships.",
  test: "An assertion in `test:content-format`, over the formatters that own section 7.",
  judgment:
    "Nothing mechanical. Purpose, truth, accessibility, voice, tone and naming need a reader, and a regex pretending to judge them would be worse than the gap.",
}

/** `null` is the honest third answer, not a missing one. Name it. */
function enforcementLabel(enforcedBy: DsContentEnforcement): DsContentEnforcementSlot {
  return enforcedBy ?? "judgment"
}

/** The tally card from /ds/consolidation, unchanged but for what it counts. */
function Tally({ slot }: { slot: DsContentEnforcementSlot }) {
  return (
    <div className="flex flex-col rounded-xl border border-border px-4 py-3">
      <span className="font-mono text-2xl text-foreground">{DS_CONTENT_BY_ENFORCEMENT[slot]}</span>
      <span className="pt-0.5 font-mono text-badge tracking-[0.12em] text-muted-foreground uppercase">
        {slot}
      </span>
      <span className="pt-1 text-caption leading-5 text-muted-foreground">
        <DsProse>{ENFORCEMENT_BLURB[slot]}</DsProse>
      </span>
    </div>
  )
}

// ---------------------------------------------------------------------------
// One rule
// ---------------------------------------------------------------------------

/**
 * A rule, anchored on its own id.
 *
 * `#cd-04` is the address the gate's failure message, a review comment and the
 * skill can all point at, so the anchor keys on the stable id rather than on the
 * title or the position in the group.
 */
function Rule({ rule }: { rule: DsContentRule }) {
  return (
    <li
      id={rule.id.toLowerCase()}
      className="scroll-mt-4 border-t border-[color:var(--sem-border-hairline)] py-5 first:border-t-0 first:pt-2"
    >
      <div className="flex max-w-3xl flex-wrap items-baseline gap-2">
        <span className={`shrink-0 ${DS_BODY_MONO}`}>{rule.id}</span>
        <h3 className={`min-w-0 ${DS_BODY_STRONG}`}>{rule.title}</h3>
        <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 font-mono text-badge text-muted-foreground">
          {enforcementLabel(rule.enforcedBy)}
        </span>
      </div>
      <p className={`pt-1.5 ${DS_BODY}`}>
        <DsProse>{rule.rule}</DsProse>
      </p>
      {/* How far the mechanism actually reaches. A badge reading "gate" next to
          a rule about all copy promises more than any of these checks deliver,
          and the gap between the promise and the check is where the copy the
          rule was written for goes unread. Judgment rules carry no scope —
          their reach is the reader's. */}
      {rule.scope ? (
        <p className="max-w-3xl pt-1 text-caption leading-5 text-muted-foreground">
          <span className="font-mono text-badge tracking-[0.12em] uppercase">Checked</span>{" "}
          {rule.scope}
        </p>
      ) : null}

    </li>
  )
}

function Group({ group, ordinal }: { group: DsContentGroup; ordinal: number }) {
  return (
    <DsPageSection
      id={`content-${group.id}`}
      eyebrow={`Group ${ordinal} · ${group.rules.length} rules`}
      title={group.title}
      description={<DsProse>{group.blurb}</DsProse>}
      collapsible
    >
      <ul className="pt-3">
        {group.rules.map((rule) => (
          <Rule key={rule.id} rule={rule} />
        ))}
      </ul>
    </DsPageSection>
  )
}

// ---------------------------------------------------------------------------
// Section 7, drawn from the formatters
// ---------------------------------------------------------------------------

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/**
 * The instant every example below is measured against: Aug 15 2026, 2:43 pm,
 * LOCAL. Local rather than UTC so `formatTimestamp` and `formatClockTime` —
 * which read the local calendar, deliberately, see `src/lib/content/
 * timestamp.ts` — print the same strings for every reader.
 */
const NOW = new Date(2026, 7, 15, 14, 43).getTime()

/**
 * The elapsed spans worth showing: the ladder's rungs, plus the two boundaries
 * that are the whole argument of CD-11. `1h30m` is the one tier that rounds UP,
 * and `6d23h` is the tier that does not.
 */
const LOOKBACKS: { elapsed: string; at: number }[] = [
  { elapsed: "30s", at: NOW - 30 * SECOND },
  { elapsed: "4m", at: NOW - 4 * MINUTE },
  { elapsed: "1h30m", at: NOW - 90 * MINUTE },
  { elapsed: "23h30m", at: NOW - 23.5 * HOUR },
  { elapsed: "6d23h", at: NOW - (6 * DAY + 23 * HOUR) },
  { elapsed: "13d", at: NOW - 13 * DAY },
  { elapsed: "45d", at: NOW - 45 * DAY },
  { elapsed: "400d", at: NOW - 400 * DAY },
]

/** Live quantity examples, including the truncation case 12,999 → 12.9K. */
const QUANTITIES = [1, 12, 123, 1_234, 12_345, 12_999, 123_456, 1_234_567]

const TIMESTAMPS: { call: string; out: string }[] = [
  { call: "formatTimestamp(3 days ago)", out: formatTimestamp(NOW - 3 * DAY, { now: NOW }) },
  { call: "formatTimestamp(400 days ago)", out: formatTimestamp(NOW - 400 * DAY, { now: NOW }) },
  { call: "formatClockTime(2:43 pm)", out: formatClockTime(new Date(2026, 7, 15, 14, 43).getTime()) },
  { call: "formatClockTime(1:00 am)", out: formatClockTime(new Date(2026, 7, 15, 1, 0).getTime()) },
  {
    call: "formatClockTime(13:05, hour24)",
    out: formatClockTime(new Date(2026, 7, 15, 13, 5).getTime(), { hour24: true }),
  },
]

/**
 * A fixed-column ladder: first cell is the input, the rest are what the owner
 * returned. Muted ink for the input, full ink for the answer, so the column a
 * reader is here to copy is the one that carries the weight.
 *
 * Not `DsTable`: that component draws the docs chrome's neutral palette, and
 * this page follows /ds/consolidation onto product tokens. The geometry is the
 * same, so the two read as one surface.
 */
function Ladder({ head, rows }: { head: string[]; rows: { key: string; cells: string[] }[] }) {
  const template = `repeat(${head.length}, minmax(0, 1fr))`
  return (
    <div className="max-w-3xl pt-3">
      <div
        className="grid gap-x-4 border-b border-border pb-1.5"
        style={{ gridTemplateColumns: template }}
      >
        {head.map((label) => (
          <span
            key={label}
            className="font-mono text-badge tracking-[0.12em] text-muted-foreground uppercase"
          >
            {label}
          </span>
        ))}
      </div>
      {rows.map((row) => (
        <div
          key={row.key}
          className="grid gap-x-4 border-b border-border py-1.5 last:border-b-0"
          style={{ gridTemplateColumns: template }}
        >
          {row.cells.map((cell, index) => (
            <span
              key={`${row.key}-${index}`}
              className={`font-mono ${DS_BODY_RUN}`}
            >
              {cell}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}

function LiveFormats() {
  return (
    <DsPageSection
      id="content-formats"
      eyebrow="Section 7 · live"
      title="What the formatters actually return"
      collapsible
    >
      <p className={DS_BODY}>
        Every row below is <DsCode>src/lib/content/</DsCode> called at render, not a table someone
        typed out of the guideline. If a tier moves, this moves with it, which is the same reason
        CD-20 forbids a surface from computing a second answer. Measured against a fixed instant so
        the page renders identically every time.
      </p>

      <DsSubSection
        title={
          <>
            Lookbacks: <DsCode>formatLookback</DsCode>
          </>
        }
        description={
          <>
            One ladder, three presentations. Full and abbreviated are a space decision made once per
            surface (CD-10); the bare column is the same call with <DsCode>suffix: false</DsCode>.
            Everything floors except the hour tier, which rounds at the half hour, so 1h30m reads as
            two hours and 6d23h stubbornly stays six days (CD-11).
          </>
        }
      >
        <Ladder
          head={["Elapsed", "Full", "Abbreviated", "Bare"]}
          rows={LOOKBACKS.map(({ elapsed, at }) => ({
            key: elapsed,
            cells: [
              elapsed,
              formatLookback(at, { now: NOW }),
              formatLookback(at, { now: NOW, style: "abbreviated" }),
              formatLookback(at, { now: NOW, style: "abbreviated", suffix: false }),
            ],
          }))}
        />
      </DsSubSection>

      <DsSubSection
        title={
          <>
            Quantities: <DsCode>formatQuantity</DsCode>
          </>
        }
        description={
          <>
            Four characters of number, one decimal place, and a truncation rather than a round:
            12,999 is 12.9K, because a count is a claim about someone&apos;s work and rounding up
            overstates it (CD-08). A metric surface, where the exact figure is the point, calls{" "}
            <DsCode>formatExactCount</DsCode> instead.
          </>
        }
      >
        <Ladder
          head={["Input", "Rendered"]}
          rows={QUANTITIES.map((n) => ({
            key: String(n),
            cells: [String(n), formatQuantity(n)],
          }))}
        />
      </DsSubSection>

      <DsSubSection
        title={
          <>
            Timestamps: <DsCode>formatTimestamp</DsCode> · <DsCode>formatClockTime</DsCode>
          </>
        }
        description={
          <>
            Three-character month with no period, the year only past a year ago, lowercase meridiem
            with a preceding space, and no <DsCode>:00</DsCode> on the hour (CD-12). The month table
            is fixed rather than locale-derived, so the server render and the client agree.
          </>
        }
      >
        <Ladder
          head={["Call", "Rendered"]}
          rows={TIMESTAMPS.map(({ call, out }) => ({ key: call, cells: [call, out] }))}
        />
      </DsSubSection>
    </DsPageSection>
  )
}

// ---------------------------------------------------------------------------
// Enforcement
// ---------------------------------------------------------------------------

function Enforcement() {
  return (
    <DsPageSection
      id="content-enforcement"
      eyebrow="Enforcement"
      title="How a rule is held"
      collapsible
    >
      <p className={DS_BODY}>
        Two mechanisms, and which one holds a rule is not arbitrary. A build contract over authored
        copy belongs in <DsCode>prebuild</DsCode>; a data-fact invariant (two modules disagreeing
        about one instant) belongs in <DsCode>tests/unit/</DsCode>. Both are frozen baselines
        rather than doors: every allowlist entry states why that string is not the defect the rule
        describes, and an entry that stops matching anything fails too, so a list cannot rot into
        permission.
      </p>
      <ul className="max-w-3xl pt-4">
        <li className="border-t border-[color:var(--sem-border-hairline)] py-3 first:border-t-0 first:pt-0">
          <h3 className={DS_BODY_STRONG}>
            <DsCode>npm run verify:content-design</DsCode>
          </h3>
          <p className={`pt-1 ${DS_BODY_RUN}`}>
            The copy gate, over <DsCode>src/components</DsCode> and <DsCode>src/app</DsCode>. It
            holds sentence case, terminal punctuation, the ellipsis character, first person,
            user-voice controls and outcome-free button labels. Its first checks are the honest
            ones: a rule whose <DsCode>enforcedBy</DsCode> is <DsCode>gate</DsCode> must have a
            check registered under its id, and the <DsCode>Checked</DsCode> line above must match
            that check byte for byte, so a rule can neither advertise enforcement it lost nor
            claim a reach the code does not have. A rule held by the suite instead has no
            counterpart here to compare against, so the gate checks the other thing it can: that
            the <DsCode>CF-</DsCode> cases its <DsCode>Checked</DsCode> line names are real.
            CD-12&rsquo;s named one that tests plurals.
          </p>
          <p className={`pt-2 ${DS_BODY_RUN}`}>
            It also carries one check that belongs to no rule above, because the defect is in the
            render rather than in the string: an expression and a word that a line break leaves
            touching, in either order, with no <DsCode>{'{" "}'}</DsCode> between them. Reading the
            source is what misleads you here, since the two lines look correctly spaced and the JSX
            transform drops the newline, so the page ships{" "}
            <DsCode>carries 22themes</DsCode>. It has no rule id because there is no writing
            decision in it to state: nothing about the copy is wrong, and the repair is always the
            same one character. The gate proves it can still see the shape on a fixture of pairs
            known to glue and known not to, so a check that finds nothing is not mistaken for a
            check that cannot fire.
          </p>
        </li>
        <li className="border-t border-[color:var(--sem-border-hairline)] py-3">
          <h3 className={DS_BODY_STRONG}>
            <DsCode>npm run test:content-format</DsCode>
          </h3>
          <p className={`pt-1 ${DS_BODY_RUN}`}>
            The section 7 suite, over <DsCode>src/lib/content/</DsCode>. It asserts the quantity ladder,
            the floor rule and the hour exception, and its CF-08 case holds the ban on a second
            time or number derivation by sweeping every module under <DsCode>src/</DsCode> for a
            hand-rolled <DsCode>ago</DsCode> string, month table or date format outside the owner.
            That one belongs here rather than in the gate because the gate reads the copy in{" "}
            <DsCode>src/components</DsCode> and <DsCode>src/app</DsCode>, and a second derivation
            is as likely to sit in <DsCode>src/lib</DsCode>.
          </p>
        </li>
        <li className="border-t border-[color:var(--sem-border-hairline)] py-3">
          <h3 className={DS_BODY_STRONG}>Judgment</h3>
          <p className={`pt-1 ${DS_BODY_RUN}`}>
            Purpose, structure, truth, volume, tone, accessibility, person beyond the two
            checkable cases, and whether a control names its outcome once past the eight words the
            gate knows by name. This page states those rules and the skill applies them. There is
            no third script coming: the moment one of these gets a regex, it will start passing
            strings that are wrong and failing strings that are right.
          </p>
        </li>
      </ul>
    </DsPageSection>
  )
}

// ---------------------------------------------------------------------------
// The skill
// ---------------------------------------------------------------------------

function Skill() {
  return (
    <DsPageSection
      id="content-skill"
      eyebrow="The skill"
      title="Deciding what a string says, before writing it"
      collapsible
    >
      <p className={DS_BODY}>
        The rules above are a reference; the skill at{" "}
        <DsCode>docs/content-design/maintainer-guide.md</DsCode> is the order to apply them in. It
        exists because the failure mode is not disagreeing with a rule, it is writing the sentence
        first and then checking it, by which point the purpose, structure, volume and speaker are
        already decided and the checklist can only tidy the result. The procedure starts before
        the draft and ends by reading it in context.
      </p>

      <DsSubSection
        title="The procedure"
        description={
          <>
            These {DS_CONTENT_SKILL_STEPS.length} headings are the skill&rsquo;s own, byte for
            byte:{" "}
            <DsCode>verify:content-design</DsCode> reads the file back and fails if the two ever
            disagree, which is what makes it safe for this page to state a procedure it does not
            own.
          </>
        }
      >
        <ol className="max-w-3xl pt-3">
          {DS_CONTENT_SKILL_STEPS.map((step, index) => (
            <li
              key={step.fromSkill}
              className="flex gap-3 border-t border-[color:var(--sem-border-hairline)] py-3 first:border-t-0 first:pt-0"
            >
              <span className={`shrink-0 pt-px ${DS_BODY_MONO}`}>
                {index + 1}
              </span>
              <div className="min-w-0">
                <h4 className={DS_BODY_STRONG}>{step.fromSkill}</h4>
                <p className={`pt-1 ${DS_BODY_RUN}`}>
                  <DsProse>{step.gloss}</DsProse>
                </p>
              </div>
            </li>
          ))}
        </ol>
      </DsSubSection>

      <DsSubSection
        title="How it reaches you"
        description="Two of the three need nothing from you. That is the argument for shipping this as a skill rather than as a document: a document is read by whoever remembers it exists."
      >
        <ul className="max-w-3xl pt-3">
          {DS_CONTENT_SKILL_ENTRY.map((entry) => (
            <li
              key={entry.how}
              className="border-t border-[color:var(--sem-border-hairline)] py-3 first:border-t-0 first:pt-0"
            >
              <h4 className={DS_BODY_STRONG}>{entry.how}</h4>
              <p className={`pt-1 ${DS_BODY_RUN}`}>
                <DsProse>{entry.detail}</DsProse>
              </p>
            </li>
          ))}
        </ul>
      </DsSubSection>

      <DsSubSection
        title="What it will not decide"
        description={
          <>
            Voice and tone. Nothing in the skill can tell you whether a sentence is warm or smug,
            plain or bloodless, so its closing section describes what good judgment looks like
            instead of pretending to hold it. A green gate is not a pass on the copy: it means the
            copy is not wrong in the {DS_CONTENT_BY_ENFORCEMENT.gate} ways a regex can see.
          </>
        }
      >
        <ul className="max-w-3xl list-disc pt-3 pl-5">
          {DS_CONTENT_SKILL_LIMITS.map((limit) => (
            <li key={limit} className={`pt-1.5 first:pt-0 ${DS_BODY_RUN}`}>
              <DsProse>{limit}</DsProse>
            </li>
          ))}
        </ul>
      </DsSubSection>
    </DsPageSection>
  )
}

// ---------------------------------------------------------------------------
// Resources
// ---------------------------------------------------------------------------

/**
 * One source, with its reachability on the outside of the card.
 *
 * The state badge sits at the top rather than in the body because it changes
 * how everything under it should be read: a `took` list under a captured source
 * is a set of claims that can be checked, and the same list under an
 * unreachable one would be a fabrication. So the unreachable card has no `took`
 * list at all — it has a zero, said out loud.
 */
function Source({ source }: { source: DsContentSource }) {
  const captured = source.state === "captured"
  return (
    <li
      id={`source-${source.id}`}
      className="scroll-mt-4 border-t border-[color:var(--sem-border-hairline)] py-5 first:border-t-0 first:pt-2"
    >
      <div className="flex max-w-3xl flex-wrap items-baseline gap-2">
        <h3 className={`min-w-0 ${DS_BODY_STRONG}`}>{source.name}</h3>
        <span
          className={
            captured
              ? "shrink-0 rounded-full bg-muted px-2 py-0.5 font-mono text-badge text-muted-foreground"
              : "shrink-0 rounded-full bg-rose-50 px-2 py-0.5 font-mono text-badge text-rose-700 dark:bg-rose-950 dark:text-rose-300"
          }
        >
          {source.state}
        </span>
      </div>
      <p className="max-w-3xl pt-1 font-mono text-badge leading-4 text-muted-foreground">
        {source.where}
      </p>
      <p className="max-w-3xl pt-1.5 text-caption leading-5 text-muted-foreground">
        <span className="font-mono text-badge tracking-[0.12em] uppercase">Probe</span>{" "}
        {source.probe}
      </p>
      {source.took.length > 0 ? (
        <ul className="max-w-3xl pt-3">
          {source.took.map((line) => (
            <li key={line} className={`pt-2 first:pt-0 ${DS_BODY_RUN}`}>
              <DsProse>{line}</DsProse>
            </li>
          ))}
        </ul>
      ) : (
        <p className={`pt-3 ${DS_BODY}`}>
          Nothing in this guideline came from it.
        </p>
      )}
      {source.left ? (
        <p className={`pt-3 ${DS_BODY}`}>
          <span className="font-mono text-badge tracking-[0.12em] uppercase">Left</span>{" "}
          <DsProse>{source.left}</DsProse>
        </p>
      ) : null}
    </li>
  )
}

function Resources() {
  return (
    <DsPageSection
      id="content-resources"
      eyebrow={
        <>
          Resources · {DS_CONTENT_SOURCE_TALLY.total} maintained inputs
        </>
      }
      title="Owners and review tools"
      collapsible
    >
      <p className={DS_BODY}>
        These entries identify the maintained rule owner, runtime formatters and review procedure.
        Read the linked source before changing a rule or claiming that a check covers it.
      </p>
      <ul className="pt-3">
        {DS_CONTENT_SOURCES.map((source) => (
          <Source key={source.id} source={source} />
        ))}
      </ul>

      <DsSubSection
        title="Product constraints"
        description={
          <>
            These product constraints apply across the conversation, controls and shared data.
            They are checked at their owning boundary and reviewed in the affected flow.
          </>
        }
      >
        <ul className="max-w-3xl pt-3">
          {DS_CONTENT_HOUSE_SECTIONS.map((entry) => (
            <li
              key={entry.section}
              className="flex gap-3 border-t border-[color:var(--sem-border-hairline)] py-3 first:border-t-0 first:pt-0"
            >
              <span className={`shrink-0 pt-px ${DS_BODY_MONO}`}>
                {entry.section}
              </span>
              <div className="min-w-0">
                <h4 className={DS_BODY_STRONG}>{entry.title}</h4>
                <p className={`pt-1 ${DS_BODY_RUN}`}>
                  <DsProse>{entry.why}</DsProse>
                </p>
              </div>
            </li>
          ))}
        </ul>
      </DsSubSection>
    </DsPageSection>
  )
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function DsContentDesignPage() {
  return (
    <div className="pb-24">
      <DsPageTitle
        eyebrow="Content design"
        title="Writing a string"
        lede={
          <>
            {DS_CONTENT_RULE_COUNT} rules in {DS_CONTENT_GROUPS.length} groups, each with the same
            string written right and written wrong. The wrong examples come from defects this app
            had or from the source material the rule answers. The rules are drawn from{" "}
            <DsCode>src/app/ds/ds-content-design.ts</DsCode>, which the copy gate reads back, so this
            page and the check can never state different lists. Where each rule comes from, and
            where this product deliberately departs, is the long-form guideline at{" "}
            <DsCode>docs/content-design/README.md</DsCode>: that document explains, this one indexes.
            Section 7 is not transcribed here at all: it is rendered live from the formatters that
            own it.
          </>
        }
      >
        {/* One card per mechanism, in ENFORCEMENT_ORDER. Three, because "is this
            enforced" has three real answers and flattening the third into a
            boolean would invite someone to close it with a regex. */}
        <div className="grid max-w-5xl grid-cols-3 gap-3 pt-6">
          {ENFORCEMENT_ORDER.map((slot) => (
            <Tally key={slot} slot={slot} />
          ))}
        </div>
        <p className={`pt-4 ${DS_BODY}`}>
          The {DS_CONTENT_BY_ENFORCEMENT.judgment} in the third card is a finding, not a gap in the
          tooling. Purpose, truth, accessibility, voice and tone are not regex-checkable: a check
          that tried would have to understand the whole moment, so those rules are held by whoever
          is writing. The honest thing is for the tally to say so rather than to report a coverage
          number the gate cannot back.
        </p>
      </DsPageTitle>

      {DS_CONTENT_GROUPS.map((group, index) => (
        <Group key={group.id} group={group} ordinal={index + 1} />
      ))}

      <LiveFormats />
      <Enforcement />
      <Skill />
      <Resources />
    </div>
  )
}
