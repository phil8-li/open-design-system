// The content design rules, and the one place that states them.
//
// WHY THIS FILE EXISTS
//
// Three surfaces need the same list: the page at /ds/content, the gate at
// `scripts/verify-content-design.mjs`, and the skill an agent loads before it
// writes a string. A hand-kept list in each is three lists, and the drift is
// silent — a rule marked "enforced" here with no check behind it reads as a
// guarantee and is not one.
//
// So the rule text lives here and the page draws it, exactly the way
// `ds-consolidation-clusters.ts` owns cluster membership and its page only
// renders. The long-form reasoning, including what came from each source and
// where this product deliberately departs, is `docs/content-design/README.md`.
// That document explains; this file states. Neither restates the other's job.
//
// WHY `enforcedBy` IS A UNION AND NOT A BOOLEAN
//
// "Is this rule enforced" has three real answers, not two: a check in the copy
// gate, an assertion in the unit test, or nothing — held by judgment. The third
// is the honest answer for voice and tone, and flattening it into `false` would
// invite someone to "fix" it with a regex that cannot read a sentence.
//
// The gate reads `enforcedBy` AND `scope` back: every rule claiming `gate` must
// have a check registered under its id and must describe its reach in the same
// words the check does. So a rule can neither advertise enforcement it lost nor
// imply a reach it never had.

/** Which mechanism holds a rule, or `null` where only judgment does. */
export type DsContentEnforcement = "gate" | "test" | null

export type DsContentRule = {
  /** Stable id. Cited by the gate, the skill, and any review that flags a string. */
  id: string
  title: string
  /** The rule, in one or two sentences. Imperative, addressed to whoever is writing. */
  rule: string
  /** A real string from this codebase, or the shape one should take. */
  do: string
  /** What the same string looks like wrong, from a local defect or a source example. */
  dont: string
  enforcedBy: DsContentEnforcement
  /**
   * How far the mechanism actually reaches, for a rule that has one.
   *
   * "CD-16 is enforced" and "CD-16 is enforced on eight exact words" are
   * different promises, and only the second is true. Without this field the
   * page and the skill read the first one, which is how a guideline stops being
   * trusted: someone ships `Confirm`, the gate is silent, and the whole
   * document is now a thing that lies. Required wherever `enforcedBy` is not
   * null, and for the gate-held rules the gate itself asserts the text matches
   * its own `scope`, so the two cannot drift.
   */
  scope?: string
}

export type DsContentGroup = {
  id: string
  title: string
  /** Why this group of rules hangs together. One sentence, shown above the rules. */
  blurb: string
  rules: DsContentRule[]
}

export const DS_CONTENT_GROUPS: DsContentGroup[] = [
  {
    id: "purpose",
    title: "Purpose, structure and truth",
    blurb:
      "Set the PACE before drafting: purpose, anticipation, context and empathy. Then make every slot earn its place and every claim survive a literal reading.",
    rules: [
      {
        id: "CD-22",
        title: "One moment, one purpose",
        rule: "Name the most important thing the person needs now and the next question or action. Give the flow one purpose and each screen one part of it; omit or move anything that does not serve the moment.",
        do: "Choose where to save this artifact",
        dont: "Manage artifacts, workspaces, sharing and permissions",
        enforcedBy: null,
      },
      {
        id: "CD-23",
        title: "Give each content slot one job",
        rule: "Write the screen as a system. The heading frames, the body adds context or value, and the action names what happens. Adjacent slots do not repeat the same phrase.",
        do: "Share this artifact / Choose who can open it / Manage access",
        dont: "Share this artifact / Share it with your team / Share",
        enforcedBy: null,
      },
      {
        id: "CD-24",
        title: "State only what you know",
        rule: "Use concrete, verifiable facts. Do not invent another person's intent or urgency, imply a false consequence, claim an experience is easier or better, or make the product sound like it watches the person. Read the grammatical subject literally.",
        do: "Reviews, comments and approvals are now grouped",
        dont: "Your team will love this easier view",
        enforcedBy: null,
      },
      {
        id: "CD-25",
        title: "Plain language has to travel",
        rule: "Prefer familiar words over idioms, humor, jargon and abbreviations that depend on one culture or language. Expect translation to expand, wrap, change direction or have no equivalent abbreviation.",
        do: "No saved artifacts",
        dont: "Nothing catch your eye?",
        enforcedBy: null,
      },
      {
        id: "CD-26",
        title: "Accessible text stands alone",
        rule: "Write labels and descriptions for someone who cannot see the surrounding visual. Name a control's outcome and, for a meaningful image, describe the useful detail and context without unnecessary identity assumptions.",
        do: "Open planning project",
        dont: "Open",
        enforcedBy: null,
      },
      {
        id: "CD-27",
        title: "Name the offer, not the absence",
        rule:
          "For invitations to start or sign in, lead with the action or benefit. Name absence when it explains an empty result, restriction or failure. In an identity lockup the title holds the action and the supporting line adds its benefit.",
        do: "Sign in / Keep your work in one place",
        dont: "Not signed in / Sign in to save and organize your work",
        enforcedBy: null,
      },
      {
        id: "CD-28",
        title: "A slot that truncates has a measured budget",
        rule:
          "Before you ship a one-line label or caption, measure its column in the running UI. A slot carrying `truncate` swallows the tail in silence, and no gate owns a ruler, so pin the length beside the string in its owner and say what you measured.",
        do: "Keep your work in one place: 27 characters, measured at 156px in a 170px column",
        dont: "Your projects and chats, saved: 174px in that same column, shipped as “and chats, sav…”",
        enforcedBy: null,
      },
    ],
  },
  {
    id: "volume",
    title: "Volume and tone",
    blurb:
      "Voice is not a setting applied evenly. It is a loudness chosen per string. In a tool someone uses all day, quiet is the default and loud has to be earned.",
    rules: [
      {
        id: "CD-01",
        title: "Default to quiet",
        rule: "Weigh the five levers (frequency, complexity, momentum, sensitivity, brand ethos) and expect four of them to point quiet. Loud is earned by a specific string, never granted to a whole surface.",
        do: "Artifact added",
        dont: "Your first artifact. This project has something to show now! (on every artifact rather than the first)",
        enforcedBy: null,
      },
      {
        id: "CD-02",
        title: "Informative is the resting tone",
        rule: "Seven tones are available and each has a limit. Informative carries most of this app; Supportive and Sympathetic carry access, permission and failure. Celebratory is rationed.",
        do: "You don't have access to this file",
        dont: "Don't worry, we'll take care of it! (Supportive tipped into patronizing)",
        enforcedBy: null,
      },
      {
        id: "CD-19",
        title: "Empty states earn voice",
        rule: "Explain why this view is empty and offer a relevant next step when available. Match expression to frequency and stakes. Keep lasting guidance outside the empty state, using existing headers or controls before adding another surface.",
        do: "No saved artifacts / Save an artifact and it will appear here",
        dont: "Nothing here.",
        enforcedBy: null,
      },
    ],
  },
  {
    id: "person",
    title: "Person",
    blurb:
      "Who is speaking, and who is being spoken to. The rule that matters most is the one about whose words a control is putting on screen.",
    rules: [
      {
        id: "CD-03",
        title: "Second person is the default",
        rule: "Refer to a person's own content, account and self in the second person.",
        do: "You don't have access to this file",
        dont: "The current user lacks access to this file",
        enforcedBy: null,
      },
      {
        id: "CD-04",
        title: "Name the actor instead of saying 'we'",
        rule: "Name the person, service or object responsible for an action. Avoid an ambiguous first-person subject when a specific actor makes the result easier to understand.",
        do: "That link couldn't be imported",
        dont: "We couldn't import that link",
        enforcedBy: "gate",
        scope:
          "all chrome; fiction modules are exempt and named in CONTENT_MODULES, and so is the /ds specimen tree",
      },
      {
        id: "CD-05",
        title: "Never write in the user's voice",
        rule: "A control is never labelled with a sentence the user is supposed to be saying. Agent turns, suggested replies and prefilled composers are the product writing, and the person presses send.",
        do: "Agree",
        dont: "I agree",
        enforcedBy: "gate",
        scope: "control labels, including a control's own children",
      },
      {
        id: "CD-06",
        title: "Name external services in words",
        rule: "Identify an external service by name on first reference. A service icon alone does not tell a person who supplied the content or performed the action.",
        do: "Google Drive changed this file",
        dont: "We've updated our terms",
        enforcedBy: null,
      },
    ],
  },
  {
    id: "emphasis",
    title: "Emphasis",
    blurb:
      "Bold is not a volume knob. It carries one specific meaning, and using it for importance spends the signal that meaning depends on.",
    rules: [
      {
        id: "CD-07",
        title: "Bold marks a variable",
        rule: "Bold means the string was pulled in from elsewhere: a name, a topic, a date, a count. Never bold for emphasis or importance. That is a size or colour decision, and weight inside a text run belongs to the type scale.",
        do: "**Planning** was moved to **Operations**",
        dont: "This action **cannot be undone**",
        enforcedBy: null,
      },
    ],
  },
  {
    id: "numbers",
    title: "Numbers, dates and times",
    blurb:
      "The section with exact right answers, and therefore the one with an owner in code. Nothing here is hand-formatted: src/lib/content/ renders every count, date and lookback in the app.",
    rules: [
      {
        id: "CD-08",
        title: "Round quantities to four characters",
        rule: "Round high quantities: at most four characters of number and then the suffix, at most one decimal place. Metric surfaces, where the exact figure is the point, show the whole number.",
        do: "12.3K likes · 1.2M likes",
        dont: "12,345 likes on a summary chip",
        enforcedBy: "test",
        scope:
          "CF-06 holds the ladder formatQuantity renders. WHICH formatter a surface reaches for, rounded or exact, is a judgment about what that surface is for.",
      },
      {
        id: "CD-09",
        title: "Lookback while recency is the point, then timestamp",
        rule: "A lookback is relative and answers 'how long ago'. A timestamp is discrete and answers 'when'. Pick per surface, and state where the surface transitions.",
        do: "6 days ago … then Jan 1, 2022",
        dont: "412 days ago",
        enforcedBy: null,
      },
      {
        id: "CD-10",
        title: "One lookback style per surface",
        rule: "Full ('4 seconds ago') or abbreviated ('4s ago', '4s') is a space decision, made once per surface and held. Abbreviations are lowercase with no period: s m h d w mo y.",
        do: "2h ago",
        dont: "2 hr ago",
        enforcedBy: "test",
        scope:
          "CF-04 holds what each style renders, and CF-08 holds that no surface hand-rolls a third one. That a surface picked ONE style and kept it is read, not tested.",
      },
      {
        id: "CD-11",
        title: "Floor every transition, except hours",
        rule: "Use the shared formatter: it floors larger elapsed units and rounds the hour tier between 90 minutes and 24 hours. Its boundary tests own this behavior; do not repeat that calculation in a label.",
        do: "6 days ago at 6d23h; 2 hours ago at 1h30m",
        dont: "1 week ago at 6 days",
        enforcedBy: "test",
        scope:
          "CF-02 and CF-03, at every tier boundary including the hour exception",
      },
      {
        id: "CD-12",
        title: "Date and clock format",
        rule: "Three-character month abbreviation with no period; the year only past a year ago; lowercase am/pm with a preceding space; no :00 on the hour.",
        do: "Jan 1, 2022 · 2:43 pm · 1 am",
        dont: "Jan. 1st, 2022 · 2:43PM · 1:00 am",
        enforcedBy: "test",
        scope: "CF-05, over formatTimestamp and formatClockTime",
      },
      {
        id: "CD-20",
        title: "No second derivation of a format",
        rule: "A count, date or lookback has exactly one function that renders it. A surface may truncate or reword the answer; it may never compute a second one.",
        do: "import { formatLookback } from '@/lib/content'",
        dont: "`${Math.round(sec / 3600)} hr ago` (one of the four disagreeing copies this rule collapsed)",
        // Held by CF-08, NOT by the copy gate. The gate reads .tsx and .ts under
        // src/components and src/app; a second derivation is as likely to sit in
        // src/lib, which only the test walks. Labelling it "gate" was a claim
        // about a check that was a `null` stub.
        enforcedBy: "test",
        scope:
          "CF-08 sweeps src/ for unit arithmetic, toLocale* calls and hand-built month tables. A derivation spelled some way the sweep has no pattern for is still possible.",
      },
    ],
  },
  {
    id: "mechanics",
    title: "Casing and punctuation",
    blurb:
      "The rules with one right answer and no interesting argument behind them. They are here so nobody has to have the argument again.",
    rules: [
      {
        id: "CD-13",
        title: "Sentence case everywhere",
        rule: "Labels, buttons, headings, menu items, tabs, column headers and aria-labels are sentence case. Proper nouns keep their capitals: Google Docs, Workspace, Mac.",
        do: "Toggle sidebar",
        dont: "Toggle Sidebar",
        enforcedBy: "gate",
        scope:
          "copy props, control labels, and any short unpunctuated string, in the app and in /ds's own shell, but not on a /ds specimen, a doc annotation, a keyboard legend or a quoted control label",
      },
      {
        id: "CD-14",
        title: "No terminal period on a fragment",
        rule: "Labels, buttons, placeholders, chips, single-clause captions and tooltips take no full stop. A caption that is a complete sentence takes normal punctuation.",
        do: "Filed with the on-call team",
        dont: "Filed with the on-call team.",
        enforcedBy: "gate",
        scope:
          "label-shaped props and control labels, but not hints, descriptions or captions",
      },
      {
        id: "CD-15",
        title: "An ellipsis means the control asks for more",
        rule: "One character, never three periods. On a control it promises a next step that needs input: 'Move…' opens a picker, 'Move' performs the move. On a placeholder it is decoration, so drop it.",
        do: "Move…",
        dont: "Move... · Search projects…",
        enforcedBy: "gate",
        scope:
          "every quoted string and every JSX text run, fiction included, but not a backticked code span, and not a sentence assembled from interpolations",
      },
      {
        id: "CD-21",
        title: "No em dash",
        rule: "A break in thought takes a comma, a colon, or a full stop and a second sentence. Choosing between the three is the work the dash was deferring, and in a string read in a hurry the answer is usually the full stop. A hyphen is not a substitute, and a parenthesis holds only words the sentence could drop. A middot between two labels is not a break in thought and is not what this bans: in 'Ours · 22' the mark is doing a list's job, not deferring a decision.",
        do: "Thanks. The product team reviews requests every week.",
        dont: "Thanks — the product team reviews requests every week.",
        enforcedBy: "gate",
        scope:
          "every quoted string and every JSX text run in the app and in /ds's own shell, doc annotations and fiction included, plus the rule registry's own prose; not on a /ds specimen, and not on the section titles the nav registry carries out of that specimen tree into the shell. That exemption is standing debt rather than a finding that the tree is clean, and this line states no figure for it: the gate re-counts it each run, and the number typed here before had drifted within a fortnight",
      },
    ],
  },
  {
    id: "naming",
    title: "Naming and CTAs",
    blurb:
      "A control that names its outcome is the cheapest usability win in the product, and the one most often traded away for a shorter string.",
    rules: [
      {
        id: "CD-16",
        title: "Name the object, then the verb",
        rule: "A control says what happens and makes sense when read alone. OK, Submit and Continue describe a mouse, not an outcome. Destructive controls name the destruction and what is destroyed.",
        do: "Archive project",
        dont: "OK",
        enforcedBy: "gate",
        scope:
          "eight exact outcome-free words on a control; the rest is judgment",
      },
      {
        id: "CD-17",
        title: "Action labels match the heading",
        rule: "A dialog titled 'Archive project' confirms with 'Archive project'. Use Cancel only to dismiss an action. When the action itself is cancellation, pair 'Cancel subscription' with a state-preserving label such as 'Keep subscription' so both choices stand alone.",
        do: "Archive project / Cancel",
        dont: "Archive project / Confirm",
        enforcedBy: null,
      },
      {
        id: "CD-18",
        title: "Errors say what happened, then what to do",
        rule: "State the known problem and a supported next step, if one exists. Do not invent a cause or recovery, or blame the person. Translate service error codes into reviewed product copy at the UI boundary; never display raw server messages. Keep the recovery visible without truncation. Keep the explanation calm and specific.",
        do: "That link couldn't be imported. Check that it's shared with you",
        dont: "Error: fetch failed",
        enforcedBy: null,
      },
    ],
  },
]

/**
 * Every rule, flattened, in group order.
 *
 * Defined THROUGH the groups rather than beside them: two lists of the same
 * rules are one edit from disagreeing, which is the defect this file exists to
 * close rather than a second instance of it.
 */
export const DS_CONTENT_RULES: DsContentRule[] = DS_CONTENT_GROUPS.flatMap(
  (g) => g.rules
)

/**
 * How many rules there are.
 *
 * Declared once because three surfaces state it — the nav badge, the page
 * header, and the start card on /ds — and a hand-typed count in any of them is
 * drift waiting to happen.
 */
export const DS_CONTENT_RULE_COUNT = DS_CONTENT_RULES.length

/**
 * Rules per mechanism, INCLUDING the ones nothing mechanical holds.
 *
 * A tally that hid the judgment-held rules would read as if the gate covered
 * the whole guideline. Purpose, truth, accessibility, voice and tone depend on
 * context, and a regex pretending to judge them would be worse than saying so.
 *
 * The numbers are DERIVED, not written. A typed tally once counted labels
 * rather than mechanisms and drifted as soon as one rule moved. Read `scope`
 * beside this: a rule can be held and still not be held everywhere.
 */
export const DS_CONTENT_BY_ENFORCEMENT: {
  gate: number
  test: number
  judgment: number
} = {
  gate: DS_CONTENT_RULES.filter((r) => r.enforcedBy === "gate").length,
  test: DS_CONTENT_RULES.filter((r) => r.enforcedBy === "test").length,
  judgment: DS_CONTENT_RULES.filter((r) => r.enforcedBy === null).length,
}
