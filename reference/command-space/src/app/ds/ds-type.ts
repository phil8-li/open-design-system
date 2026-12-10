// The /ds documentation site's prose ramp. One owner, two steps.
//
// WHAT WAS WRONG
//
// Not the number of sizes — the number of RAMPS. A description on this site was
// written five ways across seven files:
//
//   text-base leading-6   16/24   page lede            ds-docs, content, consolidation, ds-primitives
//   text-sm leading-5     14/20   section description  ds-docs, ds/page ×4
//   text-sm               14/20   matrix note          ds-primitives
//   text-body-sm leading-5     14/20   guidance body        ds-docs ×11
//   text-caption leading-4  12/16   specimen note        ds-primitives
//
// Rows two, three and four are the SAME rendered size reached two different
// ways. `text-sm` is Tailwind's default ramp; `text-body-sm` is this repo's, and the
// two differ in letter-spacing (0 vs -0.15px) and in what they do when the
// tokens move. Nothing about the page announces the split, and no reviewer
// could see it, because the literals lived in seven files. What a reader gets
// is a page that feels faintly unsettled without being able to name why: two
// paragraphs of the same apparent size, tracked differently, a few hundred
// pixels apart.
//
// WHAT THIS IS
//
// Two constants, because a documentation page has two prose roles: the sentence
// under a title, and every other sentence. Both on the repo's own UI ramp, so a
// token change in globals.css reaches the docs the way it reaches the product.
//
//   DS_LEDE   16/24 — ONE per page, directly under the h1 or the object
//             title. It is the sentence that decides whether the reader stays.
//   DS_BODY   16/26 — every other paragraph, block description, table
//             cell and list item. Same size as the guidance lists it sits
//             beside, on the same ramp, so a page reads as one document.
//
// THE BODY STEP IS `body`, NOT `bodySm`
//
// It was 14/20 until 21 Aug 2026, on the reasoning that `bodySm` is "the UI
// workhorse". It is — for CHROME. Sidebar rows, buttons, tabs and menu items
// are things you aim at, and 14px is right for a target you read in one glance.
// The /ds pages are not chrome; they are a document, and every sentence on them
// is read left to right at length: three-line "use it when" entries, prop
// descriptions, "how it is built" notes. `body` (16/26) is what the ramp calls
// "default reading copy", and the docs are reading copy. Set at 14/20 they were
// the one place in the repo asking a chrome rung to do a paragraph's job.
//
// This is why the two steps are now one SIZE apart in nothing and one ROLE
// apart in everything: the lede is a standfirst — the product's project-detail
// standfirst is `text-body leading-6` and DS_LEDE borrows it verbatim — while
// the body step takes the `body` token's own 26px leading. The 2px is the
// standfirst's, not drift, and it lives here rather than at a call site so it
// stays one decision. The ramp offers nothing between them to raise the lede
// into: `bodyLg` (18/28) was retired the same day and is not to come back a
// rung at a time, and `h4` is a heading. So the lede's rank is carried by
// position — one sentence, under the h1, before the first `DocLabel` — which is
// what the rest of this file already argues hierarchy should be carried by.
//
// BOTH STEPS ARE PRIMARY INK
//
// They used to be muted, and the size step alone was asked to carry the
// hierarchy while COLOUR was left free at every call site. It did not stay
// free: 51 hand-typed runs across nine files settled into two colours, and the
// page a reader actually met put "Use it when" in foreground beside "Reach for
// something else when" in muted — the same rank, the same size, two inks, one
// screen apart, with nothing meant by the difference.
//
// The product's own details pages answer this. The project-detail standfirst is
// `text-body leading-6 text-foreground` (project-detail-view.tsx:380) and
// drops to muted for exactly one thing: the empty-state prompt shown to an
// editor who has not written the statement yet — a sentence about the page
// rather than a sentence OF it. So: primary is the default ink for content, and
// muted is a marked case a call site has to mean. Hierarchy on this site is
// carried by size, rank and position, which is where a reader looks for it.
//
// Muted survives on things that are not prose — specimen captions, legends,
// state labels, the `dd` of a trigger/result pair — because those are
// annotations ON content rather than content.
//
// Captions are not prose and are not here: a specimen caption is 12/16 and is
// owned by `DsState` in ds-primitives.tsx, beside the cell it labels.
//
// WHAT IS DELIBERATELY NOT HERE
//
// Titles. They were the same defect one layer up — `/ds` at 4xl, the two
// documents at 3xl, a foundation page at 20px — and they are now fixed, in
// `ds-page-section.tsx`, which owns every heading rung on the site and reads
// the product's own `sectionHeadingStyle`. Prose and headings stay in separate
// owners because a heading rank is a product decision the docs BORROW, while a
// docs paragraph step is the docs' own.
//
// Both constants carry `max-w-3xl`: prose that runs the full width of a 1440px
// canvas is unreadable regardless of its size, and a measure is part of a type
// style, not a layout accident to be re-decided per call site.

/**
 * The reading measure. Prose that runs the full width of a 1440px canvas is
 * unreadable regardless of its size, and a measure is part of a type style, not
 * a layout accident to be re-decided per call site.
 */
export const DS_MEASURE = "max-w-3xl"

/** 16/24, one per page, directly under a title. */
export const DS_LEDE = `${DS_MEASURE} text-body leading-6 text-foreground`

/**
 * `body`/default, 16/26 — every other paragraph on the site.
 *
 * No `leading-*` beside it on purpose: the leading IS the token's
 * (`--text-body--line-height`), so a change in globals.css reaches the docs.
 * The moment a call site or this constant pins its own leading, the rung stops
 * being the rung and becomes a number someone typed.
 *
 * A `<p>` or a `<ul>`: something that owns its own column, so it takes the
 * measure with it.
 */
export const DS_BODY = `${DS_MEASURE} text-body text-foreground`

/**
 * The same step for a run INSIDE something already measured — an `<li>` in a
 * measured list, a cell, a span in a row. Identical type; the width belongs to
 * the container, and re-declaring it here would cap a table cell at 48rem.
 */
export const DS_BODY_RUN = "text-body text-foreground"

/**
 * `bodySemibold`, 16/26/600 — the inline heading that LABELS a body block: a
 * rule title, a script name, a source name, a step name. Not a section heading;
 * `ds-page-section.tsx` owns those ranks and they are larger than this.
 *
 * It exists because of what moving the body step up cost. These labels were
 * `text-body-sm font-semibold`, which was a rank above 14/20 copy and became a
 * rank BELOW 16/26 copy the moment the step moved — a heading set smaller than
 * the sentence it heads, nine times across two pages, all of them hand-typed.
 * Emphasis, not size, is what separates this from the paragraph under it, which
 * is exactly what the ramp's Semi bold variants are for.
 *
 * A card title is NOT this. A card whose own copy is `text-caption` keeps its
 * 14px title — the rank there is against 12px, and it never moved.
 */
export const DS_BODY_STRONG = "text-body font-semibold text-foreground"

/**
 * The mono counterpart that shares a baseline row with `DS_BODY_STRONG` — a
 * rule id, a step number, a README section. Same rung, so the pair reads as one
 * line rather than as a label and a smaller thing beside it.
 */
export const DS_BODY_MONO = "font-mono text-body text-muted-foreground"
