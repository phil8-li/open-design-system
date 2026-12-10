// Guidance for the `project-details` group — Project details.
//
// See ds-guidance.ts for what may and may not live here. Do/Don't, anatomy,
// props and theming all have owners at the section call site and the type
// refuses them here on purpose. What belongs in this file is when to reach for
// the component, where it sits, how it holds up across widths, what it does
// when you touch it, how it is reached without a mouse, and what it is built on.
//
// ORDER MATCHES THE PANEL. The entries below run in the order
// scripts/ds-nav-folders.mjs lists them, under the same folder banners, so the
// file a writer opens and the nav a reader walks are one sequence. Moving an
// entry between folders is an edit to that table, not to this file.
//
// Analytics artifacts and dashboards share ProjectCanvasChart geometry.

import type { DsComponentGuidance } from "../ds-guidance"

export const DS_GUIDANCE_PROJECT_DETAILS: Record<string, DsComponentGuidance> =
  {
    "project-details/project-sections": { summary: "A project page built from text, to-dos, boards, notes, tables, and charts." },
    "project-details/section-content": { summary: "The content inside each project section." },
    "project-details/canvas-presets": { summary: "The app’s current table and chart variations, with example data." },
    // ── Header & canvas ───────────────────────────────────────────────────
    "project-details/c6-overview-title": {
      summary:
        "The page title used for overview pages.",
      usage: {
        use: [
          "The single top-level title of an overview page.",
          "Anywhere a page needs the app's display-title register. Reusing this rather than styling a fresh heading is the whole point of it.",
        ],
        avoid: [
          "A heading inside a page. This is the page's one top-level title; a section title takes the details page's own heading tier.",
          "A title that must stay legible while the page scrolls. This one scrolls away with the content, which is why the Chats index moved its title into the details header instead.",
          "A title you expect to be clipped or balanced. The string is drawn as-is.",
        ],
      },
      responsive: [
        "The size is passed in, so the heading does not shrink on its own at any width: a narrow column wraps it instead, and the line height is tuned for that wrap rather than for a single line.",
      ],
      accessibility: {
        semantics: [
          "Always an `h1`. It is the page's top-level heading, so a page must not render two of them.",
          "The title text is the whole accessible name; nothing is added for screen readers and nothing is hidden from them.",
        ],
        gaps: [
          "Nothing enforces one per page, and nothing checks that the size passed in still reads as a heading: a caller can pass a size smaller than body text and the outline will still claim `h1`.",
          'It is not focusable and is not a scroll or skip-link target. A page that wants a "back to top" landing has to provide its own anchor.',
        ],
      },
      implementation: [
        "Size, weight and letter-spacing arrive INLINE from the design-tuned values, so they beat any Tailwind text class. That is why the class carries only weight and line height: a text-size utility added here would be dead code that reads as authoritative.",
        "The line height is a literal in the class, not a token. It only shows across a wrap, which is why the specimen carries a two-line cell.",
        "Three live call sites render it: Sandbox and Automations pass 54/600 literally, and the Area/Product-group portfolio passes the tunable values. A fourth sits inside the retired overview header, which nothing mounts. Changing the shipped register means changing those call sites, not this file.",
      ],
    },
    "project-details/c4-status-pill": {
      summary:
        "Shows a project’s health and lets you change it.",
      usage: {
        use: [
          "Reporting and editing one project's health: on track, at risk, off track, or paused. Paused sits off the severity ladder rather than at the end of it, so it is the one value with no hue.",
          "A place where the readout and the edit should be the same object, so there is no separate pencil beside the value.",
        ],
        avoid: [
          "A read-only badge. This always opens a menu; if the viewer may not change health, render the dot and the word as plain text.",
          "The project's delivery phase. That pill retired with the overview header.",
          "A saturated status chip. The overview is deliberately neutral so nothing out-weighs the card grid, and colour enters through the dot alone.",
        ],
      },
      placement: [
        "Inline on the Core memory AI summary, not in a page header: it was moved there when the tunable overview header was retired.",
        "The menu opens aligned to the pill's LEADING edge, so the values line up under the label rather than under the chevron.",
      ],
      interaction: [
        {
          trigger: "Open the menu",
          result:
            "The chip goes to a solid fill and its text darkens for as long as the menu is open, so the trigger stays visibly the source of the menu. The chevron turns with it.",
        },
        {
          trigger: "Pick a value",
          result:
            "The dot changes colour and the label changes word. In the menu the current value is marked by weight, not colour: the dot has already spent the hue.",
        },
      ],
      accessibility: {
        keyboard: [
          { keys: "Tab", result: "Focuses the pill." },
          {
            keys: "Space / Enter / Down",
            result: "Opens the menu with the first item focused.",
          },
          { keys: "Up / Down", result: "Moves between the health values." },
          {
            keys: "Enter",
            result: "Commits the focused value and returns focus to the pill.",
          },
          { keys: "Esc", result: "Closes without changing anything." },
        ],
        focus: [
          "The ring is the pill's ONLY focus indicator (unlike the app's buttons, which pair a faint halo with a border change), so it runs at full opacity. At the translucent step it inherited it measured 1.5:1, and it had nothing to fall back on.",
          "Closing the menu returns focus to the pill, which comes from the menu primitive rather than from anything here.",
        ],
        semantics: [
          "The label carries the whole meaning. The dot is an empty span, so health is never colour-only. It also means a variant that drops the word would be unreadable.",
          "The menu's roles, labelling and dismissal come from the menu primitive.",
        ],
        gaps: [
          "The pill's accessible name is just its current value: \"On track\". Nothing says that value is the project's HEALTH, so a listener is handed a phrase with no subject. Give the trigger a label at the call site.",
          "The values are ordinary menu items, not radio items. The current one is marked with a heavier weight, and weight is not announced, so a screen reader is never told which value is selected.",
        ],
      },
      implementation: [
        "The pill chrome is applied straight to the menu trigger; there is no wrapper button. Adding one would nest an interactive element inside another.",
        "An unrecognised value falls back to the first option rather than rendering an empty chip, so stale stored health cannot blank the summary.",
        "The open state is local with no prop seam, which is why the open menu cannot be captured on this page.",
        "The chevron carries no colour class of its own, so it inherits the pill's and travels with the hover and open colour change instead of staying frozen at muted.",
        "Every dot colour is a token, not a palette literal: green, amber and coral for the severity ladder, and the muted neutral for paused. Change a hue in the token, not at this call site.",
      ],
      dependencies: [
        {
          name: "radix-ui: DropdownMenu, through `@/components/ui/dropdown-menu`",
          href: "https://www.radix-ui.com/primitives/docs/components/dropdown-menu",
          role: "the trigger, the portal, keyboard navigation, dismissal, focus return, and the `data-state='open'` hook the open chrome hangs on. The chip, the dot, the fallback and the weight-marked selection are this repo's.",
        },
      ],
    },
    "project-details/details-header": {
      summary:
        "The page title, back button, and panel controls.",
      usage: {
        use: [
          "The top of any details view (an artifact reader, a conversation, an automation) so back, title and home workspace sit in one place across all of them.",
          "With the divider derived from the scroll hook exported beside it, so every surface flips its hairline on the same boundary.",
          "Views with no right panel at all, by turning the reserved corner off so it closes up.",
        ],
        avoid: [
          "A space, folder or product-group page. Those carry a clickable breadcrumb trail and their own actions. That is `project-details/space-header`.",
          "Putting a right-panel control in the actions slot. There is exactly one switch for that panel, in its own canvas-level seat; this header only reserves the hole.",
          "Giving the panel a close button of its own. The one switch answers both directions. An X inside the panel was the workaround for a switch that used to move.",
        ],
      },
      placement: [
        "It sits inside the content column, not over the canvas. That is why the right-panel switch is not in it: opening the panel narrows the column, which would throw a button in this corner hundreds of pixels left, out from under the pointer that just pressed it.",
        "The bar shares one horizontal inset with the space header, so the back arrow lands on the same left edge whether you are in a folder, a project, an artifact or a chat.",
        "The reserved corner folds away when the panel is open, because the switch parks over the panel itself and the hole would otherwise be dead air between the last action and the divider.",
        "The left-panel switch on the far left is a fallback seat only. It is hidden from the medium breakpoint up, where the panel answers for itself, and hidden at every width in the Mac window, whose native chrome owns that switch.",
      ],
      responsive: [
        "Fixed 56px tall at every width.",
        "Both the title and the project name truncate rather than wrap, so a narrow window shows two ellipses stacked.",
        "The horizontal inset steps up twice as the window grows, and the whole ladder moves from one control, so the header and the body underneath cannot drift apart.",
        "The bar is 90% opaque, dropping to 75% only where the browser supports backdrop blur.",
      ],
      interaction: [
        {
          trigger: "Scroll the page under it",
          result:
            "A hairline fades in along the bottom edge once the in-page heading has travelled underneath. It is the only thing the scroll changes: the title stays put at every position, because the name of what you are reading is wayfinding, not a scroll reward.",
        },
        {
          trigger: "Scroll back up a little",
          result:
            "The hairline does not drop again until the heading is about 24px back into view. A single threshold shimmers when a momentum scroll settles right on the boundary.",
        },
        {
          trigger: "Open the right panel",
          result:
            "The reserved corner folds shut on the panel's own timing, so the trailing cluster ends flush on the header inset instead of leaving a hole behind.",
        },
        {
          trigger: "Toggle the context card",
          result:
            "The card appears or hides, and the button takes an ink glyph on a quiet grey fill. That fill is deliberate: the card is a small surface that is easy to miss, so the button has to carry the state itself.",
        },
      ],
      accessibility: {
        keyboard: [
          {
            keys: "Tab",
            result:
              "The back arrow first, then whatever the actions slot holds, then the context-card toggle. The reserved corner is not a stop. Nothing of this header's lives in it.",
          },
          {
            keys: "Space / Enter",
            result: "Activates the focused control. Both are plain buttons.",
          },
        ],
        focus: [
          "The back arrow and the context toggle are the shared icon button, so they take its focus ring rather than one this header draws.",
        ],
        semantics: [
          "The bar is a `header` element wrapping one row.",
          "The title is a level-2 heading, not a level 1. The in-page hero is the document heading, so a reader gets one h1 and this sits under it.",
          "The back arrow carries a Back label and a matching tooltip.",
          "The context toggle is a pressed-state button: its label switches between showing and hiding the card, and `aria-pressed` carries the state, so it is not colour alone.",
          "The breadcrumb line is labelled with the project name, so the folder glyph beside it is not read as a stray graphic.",
        ],
        gaps: [
          "The title truncates with no title attribute, so a clipped name cannot be recovered by hover. Only the project crumb carries one.",
          "The reserved corner is a hidden spacer and the switch belongs to the host. Nothing in this header tells anyone the panel exists, and if the host forgets to paint the seat the corner is simply empty with no warning.",
          "Nothing associates the project crumb with the title as a breadcrumb trail: they are two adjacent strings, not a navigation.",
        ],
      },
      implementation: [
        "The right-panel switch is deliberately not in this file. This header lives inside the content column, so opening the panel used to throw the button roughly 300px left, which is why the panel needed a second X-shaped control to undo what the first one did. All that is left here is the spacer holding the seat's hole.",
        "That spacer animates its own width and mounts with its initial state suppressed, so a view loaded with the panel already open is positionally correct on frame one instead of animating into place.",
        "`showDivider` is a prop, not a scroll listener. Every caller derives it from `useScrolledUnderHeader`, exported from this same file, whose 24px hysteresis band is the thing that stops the hairline shimmering.",
        "That hook measures on scroll, on resize and through a resize observer on both the scroller and the hero, and it resets on the frame after it is disabled, so a view that mounts with no anchor never starts life with a stray divider.",
        "The context toggle needs BOTH the availability flag and a handler. Passing the flag alone renders nothing.",
        "The header inset is one exported class string shared with the space header. Do not restate it at a call site; the two surfaces have to keep one left edge, and they were 48px apart on a wide canvas when they did not.",
        "The context toggle's glyph is downscaled slightly against the panel switch seated beside it. Two glyphs at the same box size do not read as the same size when one carries more ink.",
        "Icon size comes from the workspace nav context rather than a prop, so every glyph in the header moves together.",
      ],
      dependencies: [
        {
          name: "radix-ui: Tooltip",
          href: "https://www.radix-ui.com/primitives/docs/components/tooltip",
          role: "reached through this repo's shared tooltip wrapper, for the back arrow and the context toggle. The header mounts its own provider with a 200ms delay rather than relying on one further up, so a details view can be rendered on its own.",
        },
      ],
    },
    "project-details/action-bar": {
      summary:
        "Quick access to help, bug reports, and feature requests.",
      usage: {
        use: [
          "A persistent, always-available way into product support that must not compete with the page's own content.",
          "Exactly one per view. It is fixed to a corner and takes no anchor, so a second instance lands on top of the first.",
        ],
        avoid: [
          "A page's own actions: share, create, filter. Those belong in the header action group beside the title, where they sit next to the thing they act on.",
          "The account menu. That moved into the left panel footer's Settings modal; this cluster renders the support trio and nothing else.",
          "A general floating action button. The three entries are a fixed private list inside the component, not a slot the caller fills.",
        ],
      },
      placement: [
        "Pinned to the CANVAS corner, not the viewport, and the shell is what tells it where that corner is. Nothing else moves the cluster.",
        "Those insets keep it clear of an open right panel and above the chat composer. On a surface that does not supply them the cluster falls flush into the corner, which is what the specimens on this page show.",
        "The labels open above the controls and escape any container that would clip them.",
      ],
      interaction: [
        {
          trigger: "Hover or focus a control",
          result:
            "Its label appears above it after a short delay. Once the first has opened, moving across the stack shows the others immediately.",
        },
        {
          trigger: "Click a control",
          result:
            "The support conversation starts in the canvas behind the cluster. The cluster itself does not change state. There is no selected or active control here.",
        },
      ],
      accessibility: {
        keyboard: [
          {
            keys: "Tab",
            result:
              "Moves through the three controls in order: help, bug, feature. Each is a real button and its own stop.",
          },
          {
            keys: "Enter / Space",
            result: "Starts that control's support conversation.",
          },
          {
            keys: "Focus alone",
            result:
              "Opens the label. The tooltip is not pointer-only, so the names are available without a mouse.",
          },
        ],
        focus: [
          "The focus ring is the shared Button treatment: a recoloured border plus a soft outer ring, on keyboard focus only.",
        ],
        semantics: [
          "Each control carries an explicit label equal to the text in its tooltip, so an icon-only button is never announced as an unnamed button.",
        ],
        gaps: [
          "The cluster is a plain container with no group role and no name. A screen reader hears three unrelated buttons floating in the page, with nothing saying they are one support group.",
          "The accessible name and the tooltip text are the same string, and the tooltip is also wired as the button's description, so the label is announced twice.",
          "There is no roving focus. Three stops is cheap; a fourth control would make it worth revisiting.",
        ],
      },
      implementation: [
        "Nothing mounts this component today. The help / bug / feature trio now ships as three sections inside the Settings modal, filing the same feedback record against the same endpoint; the only live import from this module is the `ProjectView` type, used by the project shell and the route sync.",
        "The three entries are a private module-level list. There is no prop for them, and `onStartFeedback`, the component's only prop, receives the clicked entry's id.",
        "The glyphs are the 18px `chrome` step from `lib/icon-tokens`, not a hand-set size. Changing them means changing the token, not this file.",
      ],
      dependencies: [
        {
          name: "radix-ui: Tooltip",
          href: "https://www.radix-ui.com/primitives/docs/components/tooltip",
          role: "reached through the app's `@/components/ui/tooltip` wrapper: it supplies the open delay, the portal and the collision handling. The 200ms delay and the top side are set here, and the labels are this repo's.",
        },
      ],
    },
    "project-details/workspace-nav": {
      summary:
        "Shows whether a group is open or closed.",
      usage: {
        use: [
          "A group header in the left panel that folds, where the Slack-style solid caret is the right register.",
          "Inside the control that does the folding, never as the control itself. It draws nothing you can press.",
        ],
        avoid: [
          "Any disclosure outside the panel's group headers. The app's shared chevron is `ui/animated-chevron`, which takes a size token and has both a right and a down variant.",
          "A folder or project row. There the folder glyph carries the open state itself. See `ui/folder-icon`.",
          "An arrow that means direction. This one means expandable and nothing else.",
        ],
      },
      placement: [
        "In the shipped call site it sits AFTER the group's label, not before it, pulled back so only 2px separate the two. The triangle reads as part of the word it discloses rather than as a separate item beside it.",
        "It is 10px inside a 20px hit box, so the pull-back is the row gap less that 2px, not a nudge. The two numbers move together.",
      ],
      interaction: [
        {
          trigger: "Fold or unfold the group",
          result:
            "The triangle turns a quarter turn on a spring. It is one glyph rotating, so there is no frame in which the mark is absent.",
        },
        {
          trigger: "Arrive with the group already open",
          result:
            "It paints at its open angle on the first frame. Nothing spins in on load, which is what keeps a restored panel from animating itself awake.",
        },
        {
          trigger: "Reduced motion",
          result:
            "The turn lands instantly. The resting angle is the same either way, so the state still reads.",
        },
      ],
      accessibility: {
        semantics: [
          "Hidden from assistive tech outright. It is a picture of a state, and the control that owns it has to announce that state itself. The shipped Chats header does, with an expand/collapse name and an expanded state on its button.",
        ],
        gaps: [
          "It contributes no name, no role and no state, and nothing warns a caller who forgets to declare the expanded state on the trigger. A group can ship where the triangle is the only signal that anything folds.",
          "There is no size prop. The glyph is a fixed 10px, so a row at a different type scale gets the same caret.",
        ],
      },
      implementation: [
        "This is one export out of a large left-panel module. The unmounted siblings that used to sit beside it have been deleted: a second collapse chevron, a chat row, a standalone chat group and an entire alternate nav. What is left in that file is reached by something.",
        "The corners are rounded by STROKING an inset triangle with a round join, not by arcs in the path. Rounding a corner retracts the tip and the shoulders, so the 0.5-unit stroke radius is what puts the outer silhouette back on the extents it would otherwise lose. The radius is in viewBox units, so it stays proportional at any size.",
        "The path is centred on the rotation origin. An off-centre path costs nothing at rest and then reads as a VERTICAL misalignment against the label once the glyph turns, which is the failure this centring exists to prevent.",
        "The spring is `motionTokens.snappy`, shared with the app's other small state changes, not a local literal.",
        "The reduced-motion branch has to live here. Motion writes the rotation inline, so the backstop in `globals.css` cannot reach it.",
      ],
      dependencies: [
        {
          name: "motion: motion.span, useReducedMotion",
          href: "https://motion.dev/docs/react-animation",
          role: "runs the rotation as a spring and reports the reduced-motion preference. Only the animation and the query come from the package. The spring is one of the app's own motion tokens and the glyph geometry is this repo's.",
        },
      ],
    },
    "project-details/content-container": {
      summary:
        "Keeps page content centered at a readable width.",
      usage: {
        use: [
          "Wrapping the body of a details page, so every surface shares one reading width and one side inset.",
          "Full-bleed rows, by dropping the cap: the padded band stays, only the readability limit goes.",
          "Any child that has to reach the canvas edge: the container measures that distance and publishes it, so the child can pull out with a negative margin and win the padding straight back.",
        ],
        avoid: [
          "Nesting two of them to get extra padding. The responsive steps compound; put the padding on the child.",
          "Using it as a surface. It is transparent by contract: a background belongs on the canvas behind it, or on the card the content draws.",
          "A hand-written width beside it. The cap is a single setting whose default matches the project grid; move that rather than adding a width of your own.",
        ],
      },
      placement: [
        "The column centres inside the canvas, not the viewport. That is the whole point of it: the reading column keeps its position while the left panel morphs beside it.",
      ],
      responsive: [
        "Side padding on the outer band steps 16 → 32 → 40px at the medium and large breakpoints.",
        "The column stops growing at 1240px by default. Past that the leftover width splits evenly either side, which is the distance the bleed measurement exists to publish.",
        "There is no lower bound. Below the smallest breakpoint the column is whatever the band leaves after 16px each side.",
      ],
      accessibility: {
        semantics: [
          "Two plain containers with no role and no label. Nothing is announced and the reading order is untouched.",
        ],
        gaps: [
          "It is not a landmark. A details page that needs a main region or a labelled section has to supply that itself, around this container.",
        ],
      },
      implementation: [
        "It measures its own band and column and publishes the leftover as two custom properties, so a descendant can bleed to the canvas edge. CSS cannot compute that distance itself: a percentage inside a custom property resolves at the USE site, where 100% means the column, not the band.",
        "The measurement runs in a layout effect and is observed on BOTH boxes, so it lands before first paint and re-runs when the canvas moves or the cap changes. The 16px fallback is the inset a list row already takes, so a surface rendered outside a container keeps today's geometry.",
        "Nothing moves when the measurement arrives. A bleed pairs a negative margin with equal padding, so the content axis is identical at 16px and at 300px.",
        "This file is also the home of the details-view rhythm: the content top offset, the header inset, the section beats, the divider and its half-beat, and the project page's own stage spacing. They are exported class strings and CSS values, not elements, and every fallback is the shipped literal so a build with the control panel off paints the same pixels. Adding a literal beat at a call site is how these pages drifted apart the last time.",
        "`unbounded` works by leaving the cap undefined rather than by setting a huge number, so the intent is readable in the DOM as well as at the call site.",
        "The inline style prop is merged after the cap and after the published bleed values, so a call site can override either on purpose.",
      ],
    },
    "project-details/canvas-view-fade": {
      summary:
        "Controls how page content appears when switching views.",
      usage: {
        use: [
          "Around whichever view the canvas is showing.",
          "For the two swaps the shell means as a change of depth: opening a chat from the canvas, and backing out of one.",
          "For every other swap too, with the depth cue off, so an ordinary page switch reads as a plain refresh.",
        ],
        avoid: [
          "The depth cue on a flat page-to-page swap. Rows in the left panel are peers, and a peer swap is a refresh; depth claims one surface is on top of another.",
          "Tying it to the view's contents rather than its identity. Anything that says \"this is a different view\" tears the old one down, so tying it to content throws the view's state away on every update.",
          "Routing a card-to-reader zoom through it. That morph carries a card's own box across, and a teardown breaks it. It is a separate system and never passes through here.",
        ],
      },
      placement: [
        "The pane fills its parent absolutely, so it needs a positioned ancestor or it escapes to the nearest one.",
        "Isolating each view in that pane is what stops a swap reflowing the canvas: the outgoing and incoming views occupy the same box instead of stacking for a frame.",
        "While a depth swap is in flight the chat plane paints above the page plane in both directions, so the layer that is on top stays on top.",
      ],
      interaction: [
        {
          trigger: "Open a chat from the canvas",
          result:
            "The page you were on sinks back to 96% and fades while the chat settles down onto it from 102%. Small numbers on purpose: this is a depth cue, not a zoom.",
        },
        {
          trigger: "Back out of that chat",
          result:
            "The exact mirror: the chat lifts back off as it fades and the page rises to its resting size. Enter and exit use the same scale per plane, which is what makes the return a mirror rather than a second animation.",
        },
        {
          trigger: "Switch pages from the left panel",
          result:
            "Nothing. The outgoing view is gone on the same frame the new one paints, so the switch is indistinguishable from a plain refresh. That includes a chat opened from a left-panel row, because those rows are peers on a flat list.",
        },
        {
          trigger: "Arrive on any new view",
          result:
            "Every mount animation inside it plays again, because arriving builds the view fresh. The grid's card-entrance stagger is the one you will notice.",
        },
        {
          trigger: "Reduced motion",
          result: "The depth cue is dropped and every swap is instant.",
        },
      ],
      accessibility: {
        semantics: [
          "It adds no role, no label and no live region. It is a keying and positioning wrapper.",
        ],
        gaps: [
          "A swap remounts the subtree with no focus management and no announcement. Focus is dropped to the document and nothing tells a screen reader that the canvas changed.",
          "During a depth swap two panes are in the DOM together for about 280ms, so both the outgoing and the incoming view are in the accessibility tree at once.",
          "Reduced motion removes the movement but not the remount, so the interruption is the same for everyone. Only the depth cue goes.",
        ],
      },
      implementation: [
        "Which swaps earn the depth motion is NOT decided here. The shell names the single destination key that gets it; everything else, including a chat opened from a left-panel row, stays instant.",
        "Two guards can veto it independently: reduced motion, and the left panel's nav-swap window. That window is read live rather than frozen at mount, because the pane it has to suppress is the one being created by the very click that opened the window.",
        "The exit variant is a function of AnimatePresence's `custom`, so a departure decides at removal time whether it is a depth change. By then the pane's own props are already frozen, which is why the flag cannot simply be read off them.",
        "A non-depth exit is not skipped, it is a zero-duration exit. That is what keeps an ordinary swap identical to a remount while still letting the pane leave through AnimatePresence.",
        "Opacity finishes ahead of scale in both directions, so the layer that is leaving reads as receding rather than dissolving in place.",
        "Each pane writes its plane to a data attribute so the frame-strip QA can measure the two against each other instead of eyeballing a still: `node scripts/qa-chat-sink-frames.mjs` records every style write on both panes.",
        'At rest the pane carries no transform, which is what lets a shared-element zoom work through it. Do not give it a layout animation to "tidy" the swap.',
      ],
      dependencies: [
        {
          name: "motion: AnimatePresence",
          href: "https://motion.dev/docs/react-animate-presence",
          role: "keeps the outgoing pane mounted long enough to leave, and carries the `custom` value the exit reads at removal time. The zero-duration exit for ordinary swaps, and the decision about which swaps are depth changes, belong to this repo.",
        },
        {
          name: "motion: variants on a motion.div",
          href: "https://motion.dev/docs/react-animation",
          role: "runs the two planes' scale and opacity. The scales, the split timings and the per-layer mirror are this repo's.",
        },
        {
          name: "motion: useReducedMotion",
          href: "https://motion.dev/docs/react-use-reduced-motion",
          role: "reports the OS preference so the depth cue is dropped at source. Motion writes the transform inline, so a stylesheet-level reduced-motion backstop could not reach it.",
        },
      ],
    },

    // ── Folders ───────────────────────────────────────────────────────────
    "project-details/space-view": {
      summary:
        "A folder’s projects and subfolders.",
      usage: {
        use: [
          "The canvas body for any folder level: the workspace root, a product group, an area, a pod, and the My-projects root. One component covers all five; depth changes the data, not the layout.",
          "Adding a new rung to the tree. A new level is a data change, not a new page.",
        ],
        avoid: [
          "A project's own page. Below a pod the folder tree bottoms out into a workspace, and that surface is the generic project detail workspace (`project-detail-generic/`).",
          "Assembling your own folder page out of the chips. The single walk that orders them lives here; reach for `project-details/space-folder-chips` directly only when the caller already owns the ordering pass, as this section's own specimens do.",
          "The curated cross-group board. At the workspace root that surface is `project-details/project-priorities-table`. Do not mount both.",
        ],
      },
      placement: [
        "It scrolls inside the canvas column rather than growing the page, so it needs a column whose height is already settled. Dropped into a box that sizes to its contents, the scroller collapses and the page grows instead.",
        "The header band runs the full width at the top; the body below it sits inside the page's reading inset.",
        "The body reserves room at the bottom for the floating composer, so the last card is never parked under it.",
      ],
      responsive: [
        "The folders grid is `auto-fill minmax(--folder-chip-min-width, 13rem)`. Column count falls out of the canvas width, so opening the right panel reflows the grid without a breakpoint.",
                "Section gaps come from `--details-section-gap` and `--details-element-gap`, both live-tunable, so a spacing change lands on every space page at once rather than here.",
      ],
      interaction: [
        {
          trigger: "Drag a chip in the folders grid",
          result:
            "The new order is saved per level and survives a reload.",
        },
        {
          trigger:
            "Create, rename or delete a project while standing on the folder that holds it",
          result:
            "The chips update with it. They are drawn from one walk of the tree, so they can never be a step behind it.",
        },
        {
          trigger: "Open the right panel",
          result:
            "The header's facepile and key-context pills fold to zero width on the panel's own spring. The breadcrumb does not move.",
        },
        {
          trigger: "Arrive at Home with an empty workspace",
          result:
            "One first-run invitation replaces the grid. It needs the folders AND the projects to be empty. A viewer with no areas but one loose draft still has something to show.",
        },
      ],
      accessibility: {
        semantics: [
          'The page\'s `h1` is `sr-only`. The visible name is the breadcrumb, which lives in a `nav` landmark and cannot carry a heading; without the hidden one the outline would start at "Projects".',
          "Each section heading is a real `h2` through `SectionHeading`, so the outline reads h1 → section → section rather than a run of styled text.",
        ],
        gaps: [
          "Nothing announces that the level changed. Navigating into a folder swaps the whole body with no live region and no focus move, so a screen-reader user hears nothing until they go looking for the new heading.",
          "The two sections at the My-projects root (folders and recent projects) hold the same projects under different headings, and nothing tells a listener that the second list is a re-cut of the first.",
        ],
      },
      implementation: [
        "ONE walk, ONE order: `applySpaceChildOrder(spaceChildren(path, scope), orderKey)` runs once here and that array is what the chips draw. The chips re-apply the same order internally to hold a live drag steady; that pass is idempotent against an already-ordered list.",
        "`useOptionalWorkspaceNav()` is optional on purpose. This view is designed to render standalone (the render tests mount it bare), and outside the provider there is no store to have changed.",
        'Pass `[]` to suppress the header pile, never `undefined`. The header reads `undefined` as "use the default four pills", which is the opposite of what the My-projects root wants.',
        "The recent-projects section gets `${orderKey}#recent`. Sharing the level's key would let a drag in one section silently rearrange the other.",
        'The facepile is not derived here. The host resolves it through `useWorkspaceRoster` so the pile and the Team tab it opens are one list. Two answers to "who is here" breaks the pile-to-panel flight.',
        "`TITLE_GAP` reads `--details-element-gap` as a CSS variable rather than through `usePortfolioSpacingControls`. That hook registers a design-control folder, and mounting this view beside the portfolio view would register the same path twice.",
      ],
    },
    "project-details/space-header": {
      summary:
        "The folder’s location, members, and actions.",
      usage: {
        use: [
          "The band above any space view: where you are, who is here, and the one verb this level allows.",
          "Anywhere the folder trail has to stand on its own. It asks the app for nothing, so it renders correctly outside the workspace shell.",
        ],
        avoid: [
          "A project or artifact page. That chrome is `project-details/details-header`, a deliberate sibling with the same h-14 geometry so the two are indistinguishable at rest.",
          "Carrying the right-panel switch. That is canvas chrome in a fixed seat (`left-panel/right-panel-toggle`); this band only reserves its hole.",
          "Adding a title block under it. The breadcrumb is the page name, and the one a screen reader announces is the hidden heading `project-details/space-view` already carries.",
          "Growing a new button for a page-level verb. Hand the action to this band and it joins the overflow menu, so a new verb never becomes a new one-off control in the chrome.",
        ],
      },
      placement: [
        "The band runs the full width so its hairline crosses the whole canvas, but its CONTENTS start at the page's own reading inset, so the leading control lines up with the first heading below it.",
        "The right cluster is two groups split by a drawn hairline: every icon action on the left of it, the two piles of objects (people, then key context) on the far right. Verbs and nouns used to interleave and the band read as five unrelated controls.",
        "The back arrow keeps its seat even at the root, where there is nothing to go back to. Collapsing it slid the whole breadcrumb 36px left on arrival.",
        "Pin sits last among the named verbs, immediately before the overflow. It is a top-level control, never a menu row.",
        "The top-right hole is held for the canvas-level right-panel switch, and only while that panel is closed. With it open the switch is parked over the panel, so the hole folds and the action group lands flush on the inset.",
      ],
      responsive: [
        "The primary action's label is `hidden 2xl:inline`. Below 1536px it is an icon-only button, which is why it carries a tooltip even though it has a visible name at the widest step. That is a viewport width, not a container width. A narrower box will not reach it.",
        "The left-panel toggle is hidden at `md` and up, and hidden at every width in the Mac shell. It is kept for `<md`, where the panel is a Sheet with no rail to expand from. It mounts unconditionally and CSS decides, so the keyboard order does not restructure mid-toggle.",
        "Breadcrumb ancestors shrink before the current crumb does. The crumb you are standing on is the one you need to read.",
      ],
      interaction: [
        {
          trigger: "Open the right panel",
          result:
            "The pile slot springs its width to zero on the panel's own reveal spring, and the neighbours it was holding apart slide with it. The controls leave on the movement the panel arrives on rather than blinking out.",
        },
        {
          trigger: "Click the pin",
          result:
            "The folder gains or loses a seat in the left panel. The glyph switches from the outline pin to the filled one and the button keeps lit ink at rest, so the state is readable without hovering or opening anything.",
        },
        {
          trigger: "Pick Share",
          result:
            "The share surface is fetched the first time you ask for it, and it stays available afterwards so closing it plays all the way out instead of blinking away.",
        },
        {
          trigger: "Reduced motion",
          result:
            "The fold happens at duration 0. The pile is gone or present on the same frame; only the travel is dropped.",
        },
      ],
      accessibility: {
        keyboard: [
          {
            keys: "Tab",
            result:
              "Walks the leading cluster, then each ancestor crumb, then the right cluster in painted order. The current crumb is skipped. It is not a control.",
          },
          {
            keys: "Enter / Space",
            result: "Activates the focused crumb, action or pile token.",
          },
          {
            keys: "⌥⌘B",
            result:
              "Toggles the left panel from anywhere. Announced on the `<md` toggle through `aria-keyshortcuts` and repeated in its tooltip.",
          },
        ],
        focus: [
          "While the pile is folded the slot carries `aria-hidden` and `inert`, so Tab cannot land focus on a facepile nobody can see.",
          "The crumb buttons take a `focus-visible` ring and nothing at rest; they sit at the same ink as the current crumb, so hover answers with a lift OFF full black rather than towards it.",
        ],
        semantics: [
          'The trail is a `nav` labelled "Breadcrumb". The current crumb is a `<span aria-current="page">` and is inert; every ancestor is a `<button>`.',
          'Every icon-only control has an `aria-label` and a matching tooltip. The pin\'s label names the folder and its direction ("Pin Planning to sidebar"), and it carries `aria-pressed`.',
          'The overflow trigger is labelled "More actions for {name}", so two headers on one page never announce the same bare "More actions".',
          "The rule between the action group and the piles is `aria-hidden`. It is a drawn division, not content.",
        ],
        gaps: [
          'The breadcrumb is not a list. A screen reader hears a run of buttons inside a nav, with no "2 of 4" and no nesting; the `/` separators are `aria-hidden`, so the structure is carried only by reading order.',
          "Crumbs are buttons, not links. There is no href, so a crumb cannot be middle-clicked, opened in a new tab, or previewed in the status bar.",
          "Nothing announces the fold. Opening the right panel silently removes the facepile and the pills from the tab order.",
        ],
      },
      implementation: [
        "ONE Create gate, and it is not in this file: `canCreateProjectHere` in `lib/create-project-destination.ts`, the same call `spaceEmptyCopy` makes for the empty state below. That is what stops a band and its canvas answering differently on one page. Do not re-add `canCreateProjectIn(path)`. It hid the button on the viewer's own Drafts, whose id is not a real area.",
        '`onAddArtifact` REPLACES Create project in the same seat rather than sitting beside it. At a leaf, "Create project" offered to start a sibling of the page you were reading.',
        "Pin is deliberately not counted in `hasMenu`, so a folder with nothing else to offer shows no `…` at all instead of a menu holding one entry that is already beside it.",
        "`shareModalMounted` latches separately from `shareOpen`, and `ShareModal` is a `next/dynamic` import, so the access-controls module stays out of the canvas's first paint.",
        "`CollapsingSlot` drives `overflow` from the animation's own lifecycle, not from the `hidden` prop. At rest it must be `visible` or the facepile's and the pill pile's in-place hover scale get clipped.",
        "The 12px separating the piles from the actions lives on the slot's INNER track, not as a `gap` on the row. That way the fold takes the separating space with it and the action group ends flush on the content inset.",
        "The header takes no workspace nav context on purpose, so its glyph size arrives through a CSS variable whose fallback is the header tier, the context's own default. Both headers resize together and this one still renders standalone.",
        "The overflow menu is a Radix DropdownMenu through `@/components/ui/dropdown-menu`, and its rows are the shared `ProjectFolderMenuItems`. An unwired verb renders disabled, never hidden, so the gate stays the permission layer's answer.",
      ],
      dependencies: [
        {
          name: "motion: motion.div / useReducedMotion",
          href: "https://motion.dev/docs/react-animation",
          role: "springs the pile slot's width and opacity on the panel's own reveal token, with `initial={false}` so a page that loads with the panel open is correct on frame one. The reduced-motion branch is written here because Motion writes the transform inline and the `globals.css` backstop cannot reach it.",
        },
        {
          name: "radix-ui: DropdownMenu",
          href: "https://www.radix-ui.com/primitives/docs/components/dropdown-menu",
          role: "the overflow menu, reached through `@/components/ui/dropdown-menu`. Only the trigger, the portal and the focus handling come from Radix. The rows are the shared `ProjectFolderMenuItems` and the capability gate is this repo's.",
        },
        {
          name: "radix-ui: Tooltip",
          href: "https://www.radix-ui.com/primitives/docs/components/tooltip",
          role: "names every icon-only control. This header mounts the `TooltipProvider` itself at `delayDuration={200}`, which is also the provider the key-context pile inside it relies on.",
        },
        {
          name: "next: dynamic",
          href: "https://nextjs.org/docs/app/api-reference/functions/dynamic",
          role: "code-splits `ShareModal` so the access-controls module is fetched the first time Share is picked, not on every canvas paint.",
        },
      ],
    },
    "project-details/space-folder-chips": {
      summary:
        "Folder and project tiles you can open or reorder.",
      usage: {
        use: [
          "The children of the current level as an openable, reorderable grid: branch folders and leaf projects alike, on one glyph.",
          "Any surface that already owns its ordering pass and wants the same chip and the same trailing rail.",
        ],
        avoid: [
          "Showing status. A chip carries a name and a glyph and nothing else; success statements, drivers and updates belong to the project's own page.",
          "Splitting the glyph by depth. A project is the folder glyph everywhere in this app; for a source or provider mark use `ui/source-mark`.",
          "Drawing your own trailing buttons on the chip. The rail is `project-details/b15-trailing-action-overlay`, and a hand-rolled one loses the occlusion mask.",
        ],
      },
      placement: [
        "The trailing controls sit ON TOP of the chip rather than in reserved space beside the label, in the app's one rail order: menu, grip, pin.",
        'Holding that space open permanently cost a chip a third of its label for two controls that are invisible most of the time, so every project read as "Returning-Use…" before anyone hovered anything.',
        "An empty branch replaces the whole grid with one panel standing exactly where the first chip would be, so the section keeps its shape and the heading above it still describes something.",
      ],
      responsive: [
        "`auto-fill minmax(var(--folder-chip-min-width, 13rem), 1fr)`: the column count is a function of the canvas width, with no breakpoint of its own.",
        "On a coarse pointer the trailing rail is pinned open. There is no hover to reveal it with.",
        "The label truncates rather than shortening for the controls; the fade over its tail only runs while the rail is showing.",
      ],
      interaction: [
        {
          trigger:
            "Hover the chip, focus a control in the rail, or open its menu",
          result:
            "The rail appears and the label's tail fades under it, on the shared reveal `ui/list-row` documents. Focus on the CHIP itself does not reveal anything.",
        },
        {
          trigger: "Pin a chip",
          result:
            "That one cluster stops waiting for the pointer and stays lit. Hiding it would hide the state, and the control that shows the state is the same control that undoes it.",
        },
        {
          trigger: "Press and drag the grip",
          result:
            "Slot centres are measured once, on pointerdown, and every pointer move asks which centre is nearest. The chips shuffle through the grid while the dragged one follows the cursor and springs back to its origin on release.",
        },
        {
          trigger: "Drop",
          result:
            "The level's order is saved. On these docs pages the save is refused, so a drag here moves nothing permanently.",
        },
        {
          trigger: "Collapse the left panel",
          result:
            "The grid re-solves in one step, with the chips' own travel switched off for that frame. Left on, every chip would read the reflow as a drag and fly across rows at once.",
        },
        {
          trigger: "Reduced motion",
          result:
            "The reorder keeps its reflow and drops the travel: same landing frame, no flight.",
        },
      ],
      accessibility: {
        keyboard: [
          {
            keys: "Tab",
            result:
              "Reaches the chip button. Enter or Space opens it: a branch descends a level, a leaf opens the project.",
          },
          {
            keys: "Tab again",
            result:
              "Reaches the pin, then the overflow trigger where the leaf has one. Focusing either reveals the whole rail through the row's `:has()`.",
          },
          {
            keys: "Tab to the grip, then Alt + Arrow",
            result:
              "Moves the chip one place within its own section, Folders or Projects, and announces the new position. The order saves through the same owner as a drop.",
          },
        ],
        focus: [
          "The chip takes a `focus-visible` ring on its own button box. The rail's controls each take their own ring plus the shared full-strength trailing ink.",
          "A control in the rail is `opacity: 0` at rest but never removed from the tab order, so focus arrives first and the reveal follows it. That is the same mechanism the pointer uses, run from the keyboard.",
        ],
        semantics: [
          'The pin carries `aria-pressed` and a label that names the folder and the direction: "Pin Review project" / "Unpin Review project".',
          'The grip is labelled "Reorder {name}" for anyone who reaches it programmatically, even though it is out of the tab order.',
          "The chip's full name is on `title`, so a truncated label is still readable on hover.",
        ],
        gaps: [
          "There is NO keyboard reorder. The grip is deliberately out of the tab order rather than advertising a control that does nothing on Enter, which means the saved order can only be changed with a pointer.",
          'The grid is a plain `div`. No `role="list"`, so a screen reader hears a run of buttons with no count and no sense of where in the set it is.',
          'A chip is a button, not a link. A leaf project cannot be opened in a new tab or middle-clicked, and nothing distinguishes "descends a level" from "opens a project" to a listener. Both announce as the folder\'s name.',
        ],
      },
      implementation: [
        "The drag is HAND-ROLLED on Motion's `drag` and `useDragControls`, NOT on Motion's `Reorder` and not on a dedicated drag-and-drop library. There is no dnd-kit or react-beautiful-dnd here, so do not go looking for one. Motion supplies the gesture and the layout projection; the slot measuring, the nearest-slot search and the moved list are all `useChipReorder` in this file.",
        "Reorder is measured against the RENDERED grid, not against an axis. The chips wrap in two dimensions, so slots are captured once on grip press. They belong to the grid, not the items, so they hold still while the items shuffle through them.",
        "The pointer's last answer is mirrored in a ref outside React. `onDrag` runs on Motion's frame loop, so release the grip in the same frame you cross a boundary and `onDragEnd` fires before that render commits; reading the rendered list at drop would save the position from one frame ago and silently undo the drag.",
        "`layout` and `drag` are on the same element, so `layout={false}` cannot stop the projection. Motion snapshots unconditionally for anything carrying `drag`. The panel morph zeroes the transition duration instead.",
        "`setSpaceChildOrder` returns early under `isSpecimenMatrix()`. Without it, a drag on a /ds page landed in the operator's own saved state and, on localhost, rewrote the checked-in `folder-order.defaults.ts`.",
        "`orderKey` is handed down, never inferred from `items[0]`: the table beside these chips applies the same order, so both have to name the level the same way, and an inferred key has no answer at all when the level is empty.",
        "The occlusion is the shared alpha contract. The chip declares `data-trailing-layout` as `two` or `three` depending on whether the leaf's viewer has any project-folder capability, and the fade width follows from that.",
        "`usePinnedFolders()` is subscribed once at the grid, which re-renders every chip; each chip then reads its own answer from `isFolderPinned`.",
        "The rail's glyph colour is the shared trailing language, not this surface's. Only the control box (`size-8`, `rounded-lg`) is local, sized to the 44px chip.",
      ],
      dependencies: [
        {
          name: "motion: drag / useDragControls / layout",
          href: "https://motion.dev/docs/react-gestures#drag",
          role: "moves the dragged chip and animates the others into their new slots. Motion supplies the gesture and the layout projection. The drop target, the ordering and the persistence are this repo's. No dedicated drag-and-drop library sits behind it.",
        },
      ],
    },
    "project-details/space-empty-states": {
      summary:
        "The starting view for an empty folder.",
      usage: {
        use: [
          "The two absences a folder page can have: a whole canvas with nothing on it, and an empty chip grid.",
          "Any page that needs an empty folder's title, its explanation and its create permission. One owner answers all three, so a header and the canvas under it cannot offer different verbs.",
        ],
        avoid: [
          "Working out locally whether the reader may create here. One owner answers it; a second answer previously let the header and empty state disagree about the same action.",
          "A fourth dashed treatment. `project-details/b7-dashed-frame` is the app's one empty stroke.",
          "The whole-canvas invitation below the root. It replaces the entire page; a mid-tree empty level wants the panel treatment, which keeps its section's footprint.",
          '"No data" as a title. The title names what the reader is looking at and the body names what will appear here and how.',
        ],
      },
      placement: [
        "The folders panel stands exactly where the first chip would have been, so the section keeps its shape and the heading above it still describes something.",
        "The table's empty row sits inside the same card as the rows it replaces, with the column header suppressed around it.",
        "The first-run invitation replaces both sections rather than stacking above them. At that point there is no hierarchy to describe, only an invitation.",
        "Three radii for three scales (16 for the page, 12 for the panel, 10 for the row's glyph box), so the dashed stroke tracks the container it frames.",
      ],
      responsive: [
        "Body copy is capped: `max-w-prose` in the panel, 38rem on the first-run canvas. Neither runs the full width of a wide table.",
      ],
      accessibility: {
        semantics: [
          "`SpaceFirstRun`'s title is a real `h2`, so it slots under the view's hidden `h1` and a listener browsing headings finds the invitation.",
          "The other two titles are spans on purpose. An empty section is not a new division of the page, and promoting it would put a heading in the outline that disappears the moment one project exists.",
        ],
        gaps: [
          "None of the three is a live region. Deleting the last project in a level swaps an empty state in with no announcement, so a screen-reader user hears nothing and finds the list gone only on the next read.",
          'There is no programmatic link between the empty state and the section heading it belongs to, so out of reading order "Nothing in Planning yet" does not say which section is empty.',
        ],
      },
      implementation: [
        "`canCreate` is `canCreateProjectHere` and nothing else. The COPY varies by depth (root, product group, area with pods, area without, Drafts, leaf). The boolean never does. Explore answers false at every depth, because the project would land in somebody else's folder.",
        'Drafts is an area-shaped ADDRESS, not an area, so `isDraftsPath` gets its own line. The generic area copy promised "projects you create in Drafts", which is not how anything gets there.',
        "One asymmetry, and it is deliberate: `SpaceFirstRun` gates its button on the HANDLER alone, while the folders-empty state gates on `copy.canCreate && handler`.",
        "The geometry is restated here rather than importing `EmptyActionCell` from `empty-action-cell.tsx`. That cell is bound to the stage row's own variables and cancels a card body's padding with a negative inline margin. Same dash, same muted tiers, no new tokens.",
        "The create button is `outline` in the two in-page states and `default` on the first-run canvas, which is the one screen where it is the only thing to do.",
      ],
    },
    "project-details/sandbox-view": {
      summary:
        "A private place to keep draft projects.",
      usage: {
        use: [
          "The destination behind the left panel's Sandbox section: everything started outside any area, with its status glanceable before it is promoted.",
          "Sketching an idea before it has a home. Drafts belong to no area, so they carry no area's memory. The explainer under the title says exactly that.",
        ],
        avoid: [
          "A row of your own for drafts. `project-details/portfolio-row` already answers every question a draft raises, and forking it means two definitions of what a project row shows.",
        ],
      },
      placement: [
        "A canvas view with no chrome header and no back arrow, unlike the chat and reader destinations: the sandbox is a place in the left panel, not something opened on top of the page you were on.",
        "The title and its explainer are centred; the Updates section and its table sit below in normal flow.",
      ],
      responsive: [
        "The content is unbounded rather than capped to a reading measure. The table needs the width. The page pads 12px at the sides and 20px from `md` up, and reserves a scrollbar gutter so the column does not shift.",
        "Below `lg` the table is a stack of cards with no columns at all. From `lg` it takes the four resizable tracks, floored at their own minimum content width, and the shell scrolls horizontally rather than crushing them.",
        "The bottom is padded by the floating composer's measured height.",
      ],
      interaction: [
        {
          trigger: "Drag a column edge",
          result:
            "The width moves in the area portfolio too. Both tables are one persisted column set, so a column dragged here opens the same way there.",
        },
        {
          trigger: "Open a row",
          result:
            "Selects the draft inside the synthetic area context it was given and leaves the details view, landing on the project itself.",
        },
        {
          trigger: "No drafts yet",
          result:
            "A dashed block invites you to start one. Dashed because an empty sandbox is a slot something goes into, not a failure. That is the same grammar the stage cards' empty cell uses.",
        },
      ],
      accessibility: {
        keyboard: [
          {
            keys: "Tab",
            result:
              "Reaches each column separator before the rows it divides, because the guides sit ahead of the content in the DOM.",
          },
          {
            keys: "Arrow keys, on a separator",
            result:
              "Resize the column. The separators report their current, minimum and maximum widths.",
          },
        ],
        semantics: [
          '"Sandbox" is the page\'s `h1` and "Updates" is the `h2` under it, so the two ranks are in order and nothing is skipped.',
        ],
        gaps: [
          "There is no back control of any kind. Leaving means using the left panel or the browser, because this view renders no chrome header.",
          "The empty state is a paragraph, not a control. It tells you to start a draft and offers no way to do it from here.",
          "Below `lg` the column separators are removed with the columns, so the keyboard resize route exists only at desktop widths.",
        ],
      },
      implementation: [
        "It takes no props at all: rows come from `draftProjects()` mapped through `findProjectContext`, navigation from `useWorkspaceNav()`, geometry from `usePortfolioSpacingControls()`. There is no seam to hand it a different set.",
        "Each draft is given a SYNTHETIC area/pod context. The table needs one to render and route a row, and a draft has no real area; a draft whose context cannot be resolved is dropped from the list rather than rendered blank.",
        '`setKey="execution"` is the same persisted column set the portfolio\'s table uses. Renaming it here would silently fork the widths a user already dragged.',
        "The section gap is the shared page rhythm, not a Sandbox setting. It used to ride a design-control folder tuned for a portfolio view this page no longer renders, and sat 26px looser than every other page.",
        "Column resize is raw pointer events in the table shell. `ResizableTableShell` writes a custom property 60 times a second and keeps React out of that loop. No drag library is involved.",
      ],
    },
    "project-details/access-controls": {
      summary:
        "Invite people and manage their access.",
      usage: {
        use: [
          "Any surface that grants or revokes access to a project. Both shipped modals build from these pieces rather than from their own fields.",
          "When the roster must show real people. Rows are real team members with the same profile card, photo and initials fallback used everywhere else in the app.",
        ],
        avoid: [
          "A roster you only need to look at. For who-is-on-this shown in a header, reach for `ui/team-facepile`, which shows the team without offering to change it.",
          "A general-purpose menu button. The role picker's choices are the two access roles and nothing else; for an arbitrary menu use `ui/dropdown-menu` directly.",
          "Naming a person once. The list is a set of rows, so a single-person detail belongs in `ui/member-profile-card`.",
        ],
      },
      placement: [
        "Designed for a modal body in one order: invite composer, then the people list, then the link row, which draws its own rule above itself and is meant to be last.",
        "The copy-link button belongs in the modal FOOTER and pushes everything after it to the right. That is why the confirm button sits at the far edge in both shipped modals.",
        "Both menus stamp themselves as modal portal content, so an enclosing action modal does not read a click inside an open menu as a click outside itself and close underneath you.",
      ],
      responsive: [
        "The invite field wraps rather than shrinking: the input holds a floor of roughly 40 characters, and below that the role picker and the Invite button drop to a second line inside the same outlined field.",
        "The copy-link button is a fixed width across all three of its labels, so the footer never resizes as the label changes.",
        "Names and emails in the roster truncate to one line each. A long name loses its tail rather than pushing the role picker off the row.",
      ],
      interaction: [
        {
          trigger: "Press the link button while access is restricted",
          result:
            'It does NOT copy. The first press turns link access on; the second copies. That is why the label reads "Enable link" before it reads "Copy link".',
        },
        {
          trigger: "Copy the link",
          result:
            'The glyph and the label crossfade to a green check and "Link copied", then revert on their own after 1.8 seconds.',
        },
        {
          trigger: "Switch link access to anyone-with-the-link",
          result:
            "A role picker springs in from the right of the row. Switching back removes it and clears any copied confirmation.",
        },
        {
          trigger: "Invite someone already on the list",
          result:
            "Nothing is added and the field clears. Matching is case-insensitive on both id and email, so re-inviting by email does not create a second row for the same person.",
        },
        {
          trigger: "Invite an email address",
          result:
            "The name is derived from the part before the @, with dots and underscores becoming spaces and each word capitalised. The new row is given an accent from a rotating palette.",
        },
        {
          trigger: "Remove access from a row",
          result:
            "The item is only in the menu when the caller passes a remove handler. Roster rows have it; the invite composer's picker does not, so the same picker cannot delete the draft role.",
        },
      ],
      accessibility: {
        keyboard: [
          {
            keys: "Tab",
            result:
              "Through the invite field, its role picker, then Invite; then each roster row's photo and its role picker.",
          },
          {
            keys: "Enter, in the invite field",
            result:
              "Submits the invite. The composer is a real form, so the submit button is not the only route.",
          },
          {
            keys: "Arrow keys / Enter / Esc, in a role menu",
            result:
              "Standard menu navigation, from the Radix primitive underneath.",
          },
        ],
        focus: [
          "The invite field draws ONE ring around the whole composer, not around the input. Focusing the text input outlines the input, the role picker and the Invite button together, because they read as a single control.",
          "Roster photos take the app's standard focus ring.",
        ],
        semantics: [
          'The invite input has a visually hidden label, "Add members by name or email", so the placeholder is not doing the naming.',
          "The roster is a real list of list items. The owner row is static text rather than a disabled control, so nothing suggests the owner's role can be changed.",
          'A role picker\'s trigger reads its current value, "Can edit" or "Can view", so the state is in the name, not only in the paint.',
        ],
        gaps: [
          "A roster photo is marked as a button and takes a tab stop, but has no key handler in this component. Pressing Enter or Space on it does nothing; the profile card opens on focus, from the hover card underneath.",
          "Adding, removing or re-roling a person changes the list silently. There is no live region, so a screen reader user gets no confirmation that an invite landed. A duplicate invite, which is silently ignored, is indistinguishable from a successful one.",
          "The copied confirmation is a label swap on a 1.8-second timer with no way to hold it.",
        ],
      },
      implementation: [
        "The state hook re-seeds by comparing the `seed` array by IDENTITY against a ref. A caller that builds the array inline will reset the whole roster on every render. Both shipped modals memoize it.",
        "The seed builder puts the current user first as the owner with the fixed id `you`, derives every other email from `unixname` (falling back to a slug of the name), and splits roles deterministically as every third member gets view. Deterministic on purpose: a random split churns the list between renders.",
        "`copied` has no setter on the hook. It is set inside the copy call and cleared by a timer, so it cannot be driven from outside. The /ds specimen reaches it by spreading a plain object into the button instead.",
        "The clipboard write is fire-and-forget with its rejection swallowed, and the URL is a synthetic internal slug of the project title, not a real route.",
        "Both the link-row spring and the copy-button crossfade branch on reduced motion inside the component. Motion writes those transforms inline, so a global CSS backstop cannot reach them.",
      ],
      dependencies: [
        {
          name: "motion: AnimatePresence, useReducedMotion",
          href: "https://motion.dev/docs/react-animate-presence",
          role: "mounts and unmounts the link-row role picker and swaps the copy button's glyph and label. Only the presence lifecycle and the reduced-motion query come from the package. The timings come from the app's own motion tokens.",
        },
      ],
    },

    // ── Tables ────────────────────────────────────────────────────────────
    "project-details/portfolio-column-header": {
      summary:
        "Column headings for the project table.",
      usage: {
        use: [
          "Once at the top of a project table, inside the same scrolling card as the rows below it.",
          "On every surface that renders the shared four columns, so a column means the same thing in each.",
        ],
        avoid: [
          "The seven-column priorities board. That table draws its own header over its own column set; use `project-details/project-priorities-table` rather than putting this one above it.",
          "An empty table. Four labels over no rows promise rows that are not there. Drop the header and show an empty message instead.",
          "Naming a column the table has no track for. The labels come from the shared column set, so add the column there and the header follows.",
        ],
      },
      placement: [
        "Directly above the rows and inside the same `project-details/d7-resizable-table` card. The card is what tells the header and the rows where every column ends; outside one, the header falls back to default widths and drifts out of line with the rows.",
      ],
      responsive: [
        "Desktop only. Below 1024px it is not rendered at all, and each stacked cell grows its own inline label in its place.",
        "Each label truncates inside its own track rather than wrapping, so dragging a column narrow shortens the word instead of deepening the band.",
      ],
      accessibility: {
        semantics: [
          "Plain text spans laid out on a grid. There is no table, row or column-header role, so nothing programmatically ties a label to the cells beneath it.",
        ],
        gaps: [
          "A screen reader gets no column context on desktop. The per-cell labels that would supply it are display-hidden above 1024px, so this band is the only column information on screen and it is associated with nothing.",
          "The band is not announced as a header row. It reads as four loose words before the first row.",
        ],
      },
      implementation: [
        "It is a thin call on the shared resizable column header, bound to the `execution` column set and the shared row grid string. The labels are the set's, which is why a header cannot name a column the grid has no track for.",
        "It owns no drag. Column edges are hit-tested and moved by the table card with raw pointer events, and no drag library is involved. The header follows only because it reads the same published width variable the rows do.",
        "Do not restate the grid template at a call site. One exported string is what keeps the header and the rows on the same tracks.",
      ],
    },
    "project-details/portfolio-row": {
      summary:
        "A project’s health, goals, team, and latest update.",
      usage: {
        use: [
          "The area status tracker and any table reporting projects on the shared four columns.",
          "Inside the scrolling card that also carries `project-details/portfolio-column-header`, so the four columns line up.",
          "Read-only for most readers. Turn editing on only where the reader may actually change the status; with nowhere to save to, the pencil never appears.",
        ],
        avoid: [
          "One area per row. Use the area-level reporting view. Use `project-details/project-priorities-table`, which reports areas over its own seven columns.",
          "Hanging more controls off the row. The status pencil is the only one it carries on purpose; a project's own verbs live in the left panel and on the folder chips, not on a reading surface.",
        ],
      },
      placement: [
        "Inside the `project-details/d7-resizable-table` card, under the header. A row rendered outside one falls back to default column widths.",
        "The pencil is pinned to the top-right of the name cell and that cell permanently reserves its space, so revealing it never nudges the project name.",
      ],
      responsive: [
        "Below 1024px the four columns become one stacked column and each cell grows its own inline label.",
        "Above it the tracks stop shrinking at the width they resolve to, and the card scrolls sideways rather than squeezing.",
        "Prose is clamped to four lines with the full text carried as the cell's title, so one long update cannot set the height of every other cell in the row.",
        "The project name wraps to two lines rather than truncating: a clipped name is content the column threw away.",
        "On a coarse pointer the pencil is permanently visible and grows to a 44px target, and the name cell reserves more room for it.",
      ],
      interaction: [
        {
          trigger: "Hover or focus anywhere in the row",
          result:
            "The edit pencil fades in, on rows the reader may edit. The keyboard reveal is given no fade at all, so the control is simply there the moment it is reached.",
        },
        {
          trigger: "Click the row",
          result:
            "Opens the project, unless the click landed on something inside it. Buttons and links are excluded automatically, and so is anything marked as the row's own click token, which is how a driver's face stays a face rather than a navigation.",
        },
        {
          trigger: "Click the pencil",
          result:
            "The four read-only cells are replaced in place by the editor. The row takes a muted fill and a rail down its leading edge, and the height change is animated rather than cut.",
        },
        {
          trigger: "Save",
          result:
            "The pencil becomes a green check and pins itself visible for about a second, so the confirmation survives the pointer leaving, then focus returns to it.",
        },
        {
          trigger: "Click a driver face, or the +N token",
          result:
            "A face opens that person's profile card; the token opens the full roster of drivers in a modal.",
        },
        {
          trigger: "Drag the line between two columns, from any row",
          result:
            "Resizes that column live. Every table on these four columns moves with it, and the width is remembered for the next visit.",
        },
      ],
      accessibility: {
        keyboard: [
          {
            keys: "Tab",
            result:
              "Focuses the row when it can be opened, drawing an inset ring. A row with nowhere to go is not a tab stop at all.",
          },
          {
            keys: "Enter",
            result:
              "Opens the project, but only while the row itself holds focus. Enter pressed inside a control in the row is left to that control.",
          },
          {
            keys: "Tab, then Space or Enter",
            result:
              "Reaches the edit pencil and opens the editor. The pencil is its own stop after the row.",
          },
        ],
        focus: [
          "The pencil is revealed by focus inside the row as well as by hover, and the keyboard reveal has its fade removed so it is not half-transparent when it is reached.",
          "After a save or a cancel, focus is put back on the pencil on the next frame rather than dropped to the document.",
          "The row's focus ring is drawn inset with its transition suppressed, so it appears immediately instead of easing in behind the hover wash.",
        ],
        semantics: [
          "When the row can be opened it takes the link role and a label naming the project, so a screen reader hears the project and its purpose rather than the whole run of cell text.",
          "The pencil's label changes with its state, edit versus saved, and a visually hidden polite status announces the save.",
          "The status glyph is hidden; the coloured words beside it are what carry the state.",
        ],
        gaps: [
          "Space does not activate the row. Enter is the link-role convention and Enter works, but a reader who reaches for Space gets nothing.",
          "It is a link role on an element with no href, so there is no middle-click, no open-in-new-tab and no browser context menu.",
          "There are no table semantics: no row or cell roles, and the per-cell column labels are display-hidden on desktop. A screen reader hears four unlabelled runs of text with no column context.",
          "The swap into the editor is silent. Nothing announces that the row's cells have become a form; only the field that takes autofocus hints at it.",
        ],
      },
      implementation: [
        "Everything drawn is derived from one overview lookup off the area, pod and project, not passed in piecemeal. Adding a display field means teaching that lookup, not widening the props.",
        "The update text has one owner, shared with the project page's summary and the core-memory card, so the row and the page cannot report different words.",
        '"Was this click meant for something inside me?" also has one owner, shared with the priorities board and the expandable card. A nested control that is not a button, a link or a `role="button"` has to mark itself as a row token, or clicking it navigates instead.',
        "Editing, saved and the drivers modal are private state with no prop and no attribute behind them. They are reachable only from a real click, which is why the design-system matrix documents them as unreachable rather than staging them.",
        "The saved confirmation runs on a ~1.1s timer that is cleared both on unmount and when a new edit begins.",
        "The layout animation is opted out of twice: by reduced motion, and by a flag the row sets false for keyboard dismissals, so a cancel that never had a pointer never animates.",
        "The grid template is exported and shared with the header, and the resolved widths arrive through a custom property published by the table card. Neither belongs at a call site.",
        "There is no drag library here and no Motion `Reorder`: rows are not reorderable. The column-edge drag the row takes part in is raw pointer events owned by the card around it.",
      ],
      dependencies: [
        {
          name: "motion: layout animation",
          href: "https://motion.dev/docs/react-layout-animations",
          role: "absorbs the height change when the read-only cells swap for the editor. A plain layout animation, not a shared-element morph, and switched off under reduced motion.",
        },
        {
          name: "motion: AnimatePresence",
          href: "https://motion.dev/docs/react-animate-presence",
          role: "crossfades the pencil into the saved check and back, one glyph at a time. Only the exit handling comes from the package; the timer that clears the saved state is this repo's.",
        },
        {
          name: "motion: useReducedMotion",
          href: "https://motion.dev/docs/react-use-reduced-motion",
          role: "reports the OS preference so the layout animation and the crossfade are dropped at source, where a stylesheet backstop could not reach Motion's inline styles.",
        },
      ],
    },
    "project-details/portfolio-row-editor": {
      summary:
        "Edit a project’s status and update directly in the table.",
      usage: {
        use: [
          "Editing a project's status where it is read, in the row itself, rather than in a dialog away from the table.",
          "Inside a parent laid out on the shared four-column grid. The form contributes no box of its own, so its cells land directly on those tracks.",
        ],
        avoid: [
          "Wrapping it in a form of your own. It is already one, and a nested form drops the submit.",
          "Adding your own Cancel and Save. The footer owns the rule that ties Save to valid-and-changed, and a second pair would not know about it.",
          "Editing anything but the status fields. The name is a heading here, and the watch and next notes ride through untouched. A project's other properties belong to the project's own edit flow.",
        ],
      },
      placement: [
        "It replaces the row's four read-only cells where they sit. The row around it takes a muted fill and a rail down its leading edge, so the table shows which row is open.",
        "The footer spans all four columns under a rule, so the buttons sit at the row's trailing edge rather than inside the last column.",
      ],
      responsive: [
        "The field labels are visible in the stacked narrow layout and visually hidden on desktop, where the column header already names them.",
        "Every text field carries the same minimum height, so the three columns stay level before anything is typed.",
        "The footer keeps a minimum height whether or not it is carrying a message, so the row does not jump when validation text appears.",
      ],
      interaction: [
        {
          trigger: "Open the editor",
          result:
            "Focus lands in the health picker, and when the swap came from a pointer the four cells fade in. A keyboard-driven swap gets no fade.",
        },
        {
          trigger: "Escape",
          result:
            "Cancels from anywhere in the form, and tells the row not to animate the way back.",
        },
        {
          trigger: "Type in any field after a failed save",
          result:
            "The failure clears on the first keystroke. The footer message is one shared slot, so the error goes as soon as you start fixing it.",
        },
        {
          trigger: "Cancel or Save with the keyboard",
          result:
            "The exit animation is skipped. The form tells keyboard from pointer by whether the click carried pointer coordinates at all.",
        },
        {
          trigger: "Save",
          result:
            "Every field and both buttons go disabled and the Save icon becomes a spinner until the handler resolves. A rejection puts an alert in the footer and leaves the draft exactly as typed.",
        },
      ],
      accessibility: {
        keyboard: [
          {
            keys: "Tab",
            result:
              "Health picker, then success statement, drivers and updates, then Cancel and Save, in reading order.",
          },
          {
            keys: "Escape",
            result: "Cancels from any field or button in the form.",
          },
          {
            keys: "Enter",
            result:
              "Inserts a newline in a text field; it does not submit. Submitting is Enter or Space on the Save button.",
          },
        ],
        focus: [
          "The health picker takes focus on mount, so the keyboard is already inside the form when it appears.",
          "Every field marks focus with a border colour change plus a faint ring. The border is the full-strength indicator on its own, which is why the ring is allowed to be that light.",
          "Restoring focus after the form closes is the row's job, not the form's. The form only reports how it was dismissed.",
        ],
        semantics: [
          "The form is labelled with the project name and marks itself busy while a save is in flight.",
          "Every field has a real label: visible in the stacked layout, present but visually hidden on desktop.",
          "An empty field marks itself invalid; a save failure is an alert, so it is announced without moving focus.",
        ],
        gaps: [
          "Every invalid field points its description at the same footer slot, and that slot stays empty until there is both an invalid field and a change. A field can therefore announce itself invalid while its description says nothing.",
          "The message is generic (complete every field) and never names which field is empty.",
          "Nothing traps focus. Tab moves straight out of the open editor into the rest of the table while the form is still open.",
          "Everything is disabled while saving, including the button just pressed. A disabled element loses focus, so a keyboard user can be dropped to the document until the save resolves.",
        ],
      },
      implementation: [
        "Every field is seeded from the overview object and diffed back against that same object. It is both the initial value and the change baseline, which is why Save is disabled at rest by construction rather than by a flag someone has to set.",
        "Goals, the progress update, and the next Todo are writable here. Watch and Drivers are carried through untouched so removing Drivers from the table does not erase project data.",
        "Keyboard and pointer dismissals are told apart by the click's detail count being zero, and that flag is passed up so the caller can skip the exit animation.",
        "The root is display:contents. It lays out only inside the shared grid; wrap it in anything with a box of its own and the four cells stop landing on the tracks.",
        "The four cells honour reduced motion. The footer does not: its fade is unguarded, so under reduced motion the cells snap in while the action bar still fades.",
      ],
      dependencies: [
        {
          name: "motion: animation shorthands",
          href: "https://motion.dev/docs/react-animation",
          role: "runs the per-cell entrance crossfade. Nothing here is layout-animated, so the opacity shorthand is safe as written; the row around it owns the layout animation.",
        },
        {
          name: "motion: useReducedMotion",
          href: "https://motion.dev/docs/react-use-reduced-motion",
          role: "collapses the cell entrance to zero duration at source. Motion writes the style inline, so a stylesheet-level backstop could not reach it.",
        },
      ],
    },
    "project-details/portfolio-status-mark": {
      summary:
        "Shows project health through both shape and color.",
      usage: {
        use: [
          "Beside the status words, in any row or status line that reports project health.",
          "Wherever that three-state vocabulary appears, so one state is one glyph across every table.",
        ],
        avoid: [
          "Using it as the only statement of status. It is hidden from assistive tech on purpose; pair it with the status label from the same shared status table, which is what both tables that use it do.",
          "Re-tinting it per surface. The colour belongs to the health value, not to the page. Change it once for the value and every surface moves together.",
          "A state outside the three health values. The table has exactly three entries; another vocabulary needs its own mark rather than a fourth glyph smuggled in here.",
        ],
      },
      accessibility: {
        semantics: [
          "Always hidden from assistive tech. The accessible name is the text beside it: the coloured status words in the tracker row, and the row's own label in the priorities board, which ends in the same words.",
        ],
        gaps: [
          "Nothing enforces the pairing. Rendered alone the mark is silent to a screen reader and there is no warning.",
          "Its hue is held to the decorative 3:1 bar, not the 4.5:1 text bar. Do not reuse that colour on the words next to it. The shared table carries a separate, darker text colour for exactly that.",
        ],
      },
      implementation: [
        "One shared status table owns the glyph and both colours for each health value, and the mark, the status line and the board's row labels all read it. A status has one appearance app-wide because there is one table, not because three call sites agree.",
        "The colour is an inline style and the class name is merged after the default size, so a call site can change the size but not the hue.",
        "The glyphs come from the repo's own icon facade, aliased at the lucide import path in the TypeScript config. Extents differ from upstream lucide, so measure against what this repo ships.",
      ],
    },
    "project-details/project-priorities-table": {
      summary:
        "Project priorities grouped by product group.",
      usage: {
        use: [
          "Reporting at org altitude, where a row is an area with an owner, a success statement and a status worth escalating.",
          "As a page section given the full canvas width.",
          "Read-only by default. Give the board somewhere to go when a row should open the area it reports on; leave it out and rows stay plain reading, rather than advertising a link they cannot honour.",
        ],
        avoid: [
          "Project-level status. Four of these columns belong to the priorities report. For projects use `project-details/portfolio-row` under `project-details/portfolio-column-header`, the shared four-column tracker.",
          "Two boards on one page. Each brings its own filter rail, and neither rail can then say which board it filters.",
          "Driving the filter from outside. The board owns it privately; a surface that must control the selection wants `project-details/project-priorities-filter-rail` over its own list.",
        ],
      },
      placement: [
        "With a title, the filter rail sits in the heading row hard against the trailing edge: filters belong at the right hand of the heading they filter. Without one they become a centred band above the results.",
        "Groups are separate cards stacked down the page, and a group's name is not a heading above its card: it titles the card's leading column instead, so the name is not spent twice on one line.",
      ],
      responsive: [
        "The heading row wraps. Past roughly a 700px canvas the rail drops to a second line and stays right-aligned, rather than the title collapsing to an ellipsis or the filters scrolling out of sight.",
        "Seven tracks with a desktop floor at the width they resolve to; below that the card scrolls horizontally instead of squeezing, which is how a dense board is read anyway. The floor follows a dragged column rather than sitting at a frozen number.",
        "Below 1024px each row becomes a stack of labelled cells, the column header disappears, and there are no column edges to drag.",
        "Coarse pointers get no column edges at all. There is no hover to reveal them with, and a 12px lane is not a touch target.",
        'Prose cells clamp to four lines with the full text on the cell\'s title. An empty one shows an em dash and reads as "nothing reported".',
      ],
      interaction: [
        {
          trigger: "Click a filter pill",
          result:
            "Narrows the board to one health state. When nothing matches, the cards are replaced by a single message that is announced.",
        },
        {
          trigger: "Hover a row",
          result:
            "The wash runs the full seven-column track, edge to edge of the card, rather than stopping where the tracks stopped fitting.",
        },
        {
          trigger: "Click a row",
          result:
            "Opens the area it reports on, when the caller gave it somewhere to go. A click on a driver's face opens that person's card instead: the face is a control even though it is not a button.",
        },
        {
          trigger: "Drag the line between two columns",
          result:
            "Resizes it live. Every card on the board moves together, because a width belongs to the column set and not to one card, and it is remembered for the next visit.",
        },
        {
          trigger: "Double-click a column edge",
          result: "Hands that column back to its flexible track.",
        },
      ],
      accessibility: {
        keyboard: [
          {
            keys: "Tab",
            result:
              "Reaches the column separators before the rows. They are ahead of the content in the DOM, so a separator is tabbed to before the rows it divides, not after the last one.",
          },
          {
            keys: "Left / Right on a separator",
            result: "Moves that column edge 16px at a time.",
          },
          {
            keys: "Home / End on a separator",
            result: "Jumps the column to its minimum or its maximum width.",
          },
          {
            keys: "Backspace / Delete on a separator",
            result:
              "Hands the column back to its flexible track, the keyboard equivalent of double-clicking the edge.",
          },
          {
            keys: "Enter on a row",
            result:
              "Opens the area, when the board was given somewhere to go. Rows are not tab stops otherwise.",
          },
        ],
        focus: [
          "The separators take focus while taking no pointer events at all. The hit-testing belongs to the card, so the keyboard route costs the rows none of their own hover.",
          "A focused separator paints the same one-pixel hairline an armed or dragging edge does, so the keyboard sees exactly what the pointer sees.",
        ],
        semantics: [
          "Each group is a labelled region carrying the product group's name, so the name survives in the accessibility tree even though no heading is drawn above the card.",
          "Each row is labelled with the area's name and its status words; the status glyph itself is hidden.",
          "The separators report an orientation and their current, minimum and maximum width.",
          "The empty result sits in a polite live region, so a filter that matches nothing is announced.",
          "A cell with nothing to report carries hidden text saying so rather than leaving a bare dash.",
        ],
        gaps: [
          "No table semantics. It is a grid of articles and divs with no row, cell or column-header roles, and the per-cell labels are display-hidden on desktop, so a screen reader hears seven unlabelled runs of text per row.",
          "A filter that still matches rows announces nothing. Only the empty case is live.",
          "The results region is a fixed id, so a second board on the page breaks the link from the pills that claim to control it.",
          "A live drag is silent to assistive tech: the reported width updates when the drag commits, not while it moves.",
        ],
      },
      implementation: [
        "The active filter is private state with no prop and no attribute behind it. Only a real click on a pill can change it, which is why the specimen documents the filtered and empty views as unreachable.",
        "Rows are rank-sorted first and then bucketed by product group, so each card is in rank order and the cards appear in the order their first row does.",
        "The leading column is renamed per card with the group's name through a label override. The seven-column set is not forked to do it.",
        "Owner and co-drivers resolve through the shared member lookup, owner first. An id that fails to resolve falls back to an initials chip. In this curated fixture that means a typo, not a person.",
        "The facepile is the app's one drivers cell and it is read-only here: no open handler, so every face is a hover-card trigger marked as the row's own click token rather than a button that would lie about what pressing it does.",
        "The status glyph and the status words come from the same shared status table as the project tracker, and take different entries from it: the decorative hue for the glyph, a darker one for the text.",
        "Column widths are stored per column set in the browser, so all the cards on this board share one set of widths while the four-column tracker keeps its own.",
        "The drag is raw pointer events owned by the table card. There is no drag library and no Motion `Reorder` here: columns resize, and neither rows nor columns reorder.",
        "The gap between the heading row and the results is the only spacing hook exposed, and it takes a CSS length as well as a number.",
      ],
    },
    "project-details/project-priorities-filter-rail": {
      summary:
        "Filter project priorities by health.",
      usage: {
        use: [
          "Above the priorities board, either as the trailing half of the section's heading row or as a centred band when there is no heading to hang off.",
          "Filtering by health where the counts are themselves information: how many areas sit in each state is half of the priorities report.",
        ],
        avoid: [
          "Any other data set. The counts are read from the priorities board itself and cannot be handed in, so a rail over another list would show the wrong numbers.",
          "Switching between peer views. A pill here narrows one list; for moving between views use `ui/tab-strip`.",
          "Multi-select filtering. It holds a single value and All is the only way back out; independent toggles are a different control.",
        ],
      },
      placement: [
        "It hugs the trailing edge while the pills fit and scrolls from its leading edge once they do not. The alignment is an auto margin, which only bites while there is spare room.",
        "Which edge it hugs is the caller's decision: trailing when it shares a row with a heading, centred when it is the whole row.",
      ],
      responsive: [
        "The rail scrolls horizontally on its own rather than wrapping, so it never deepens the header row it sits in.",
        "Every pill keeps its label on one line; nothing truncates.",
      ],
      interaction: [
        {
          trigger: "Click a pill",
          result:
            "Filters the board immediately. Clicking the pill that is already selected still fires a change, so a caller that treats it as a toggle has to say so itself.",
        },
      ],
      accessibility: {
        keyboard: [
          {
            keys: "Tab",
            result:
              "Each pill is its own stop, in reading order. Four filters is four presses to cross.",
          },
          { keys: "Space / Enter", result: "Applies the focused filter." },
        ],
        focus: [
          "The ring is drawn on keyboard focus only; clicking a pill does not leave one behind.",
          "A pill scrolled out of the rail is still in the tab order, so the keyboard can reach filters the eye cannot see.",
        ],
        semantics: [
          "The four pills are one labelled group, so they are announced as a filter set rather than as four loose buttons.",
          "Selection is carried as a pressed state on the button, not as a tab or radio selection.",
          "Each pill declares that it controls the board's results region, so the link between the control and what it changes is in the accessibility tree.",
          "The count is part of the visible label, so it is read out with the state rather than sitting beside it as decoration.",
        ],
        gaps: [
          "Nothing announces the outcome of a filter. The pressed state changes, but the new row count is not spoken. Only the case where nothing matches is in a live region, and that region belongs to the board.",
          "The controlled region is a fixed id. Two rails, or two boards, on one page and the reference is ambiguous.",
          "The scrollbar is hidden in both engines, so on a narrow canvas there is no visual cue that more pills exist past the edge.",
        ],
      },
      implementation: [
        "Fully controlled: the rail holds no selection state. The board owns the value, which is also why every selected state is reachable by prop in the design-system specimen while the board's own copy is private.",
        "The counts are memoised once with no dependencies and are totals over the whole fixture, so they do not shrink as the filter narrows the list. That is the intent for a filter rail, and it is the thing to revisit before wiring this to live data.",
        "The predicate the counts use is exported beside the rail. Filter the list with that same function or the counts and the rows can disagree.",
        "These are plain buttons carrying a pressed attribute, not a Radix toggle group and not a radio group. Adding roving focus would change the tab-stop count from four to one, which is a real change to how the rail is crossed.",
        "The pill is the house header-pill vocabulary at 28px, disc radius, small text and no outline, deliberately quieter than the table. The earlier taller outlined version put six competing outlines above a table whose own header is a single muted band.",
      ],
    },
    "project-details/d7-resizable-table": {
      summary:
        "A table with adjustable columns and horizontal scrolling.",
      usage: {
        use: [
          "Any project table: the portfolio's execution columns, the Project priorities board.",
          "Wherever a header band and a stack of rows must agree on where every column edge is.",
          "A table that must NOT be resizable. Give it no columns to divide and no edges appear, so nothing is grabbable and the rows keep every press.",
        ],
        avoid: [
          "The header band and the rows themselves. Those are `project-details/portfolio-column-header` and `project-details/portfolio-row`; this is only the shell they sit in.",
          "A list whose items have nothing to line up. That is a row list: `project-details/d4-detail-row`.",
          "Declaring the columns twice. The shell and the rows share one definition, or the draggable edges land where no visible edge is.",
        ],
      },
      placement: [
        "The guides are laid out on the SAME grid as the rows and stretched to the table's full height, the 20px of row padding at each end included, so a line reads as the column edge itself rather than as a bar laid beside it, from the header band down past the last row.",
        "Each guide straddles the 24px gutter between its column and the next. There is no guide past the last column: there is no edge between it and a neighbour to move, and dragging the card's own right edge would only grow the scroll region.",
        "The edges come BEFORE the rows in reading order, so the keyboard reaches a column edge ahead of the rows it divides rather than after the table's last one.",
      ],
      responsive: [
        "Below 1024px the guides and the header band are both dropped and the table becomes a stack of cards, with no columns to divide.",
        "The desktop floor is asked of the tracks rather than restated as a sum of rem values, so it follows a dragged column instead of going stale. Under that floor the card scrolls horizontally rather than squeezing the tracks.",
        "On a coarse pointer the guides are hidden, and pointer handling bails on a non-mouse, non-pen pointer anyway. There is no hover to show an edge with, and a 12px lane is not a touch target.",
      ],
      interaction: [
        {
          trigger: "Move the pointer near a column edge",
          result:
            "The edge arms: a hairline appears and the whole table takes the resize cursor, outranking the rows' own pointer cursor.",
        },
        {
          trigger: "Drag an armed edge",
          result:
            "Every table on the same column set follows live. The width belongs to the SET, and a drag that moved only its own card would look like the others snapped into place on release.",
        },
        {
          trigger: "Press without moving",
          result:
            "It is not a resize. The click reaches the row under the pointer, exactly as it did before there were edges to grab; only a press that actually travelled swallows the row's click.",
        },
        {
          trigger: "Double-click an edge",
          result: "Hands that column back to its flexible track.",
        },
        {
          trigger: "Press on a row's own control",
          result:
            "Never arms an edge. The trailing menu and the inline pencil both sit within a few pixels of a gutter, and they keep their press.",
        },
      ],
      accessibility: {
        keyboard: [
          {
            keys: "Tab",
            result:
              "Reaches each column edge in order, ahead of the table's rows.",
          },
          {
            keys: "Arrow Left / Right",
            result:
              "Moves the edge 16px, clamped to that column's own minimum and maximum.",
          },
          {
            keys: "Home / End",
            result: "Jumps the column to its minimum or its maximum.",
          },
          {
            keys: "Backspace / Delete",
            result:
              "Hands the column back to its flexible track, which is what a double-click does with a pointer.",
          },
        ],
        focus: [
          "A focused edge paints the same one-pixel hairline an armed edge does, so a keyboard reader sees exactly what a pointer reader sees.",
          "The guides take no pointer events yet stay focusable. That is what makes the keyboard contract cost the rows nothing: the overlay never sits between the reader and a row.",
        ],
        semantics: [
          'Each edge is a separator with a vertical orientation, named for the column it resizes: "Resize Status column".',
          "It reports a current width, a minimum and a maximum. The current value is the stored width if there is one and otherwise a real measurement of the resolved track, so a column nobody has dragged still reports a number.",
        ],
        gaps: [
          "The reported width is a bare pixel count with no unit, so a listener hears a number and no dimension.",
          "Nothing is announced when a width commits. The value updates silently.",
          "The guides are display-hidden below 1024px and on a coarse pointer, which takes them out of the tab order too: there is no keyboard resize on a narrow window or a touch device.",
          "The last column has no edge of its own and can only be resized by moving the one before it.",
        ],
      },
      implementation: [
        "ONE custom property carries the whole table. The shell publishes the resolved template and the header and every row read it through their shared grid class, so a drag writes one property on one element and the entire table follows: no per-row state, no per-cell style, and no React commit between frames.",
        "The drag writes that property straight onto the DOM for the duration and commits to the column-width store only on release.",
        "The set attribute on the card is how a drag finds its sibling tables. That list is snapshotted at pointer-down and cannot change mid-gesture.",
        "The guide overlay takes no pointer events end to end; the SHELL decides on pointer-move whether the pointer is on an edge. An overlay that took the hit would sit between the reader and the row: the row would lose hover and its trailing actions three times per sweep, and a click in the gutter would stop opening the project.",
        "Pointer-down cancels the default only (text selection and the focus move) and never stops propagation, so anything a row wanted from that press it still gets.",
        "The resize cursor and the selection block are set on the document body for the duration, because the pointer wanders off the edge the moment the drag starts moving.",
        "Omitting the row template is the switch that disables resizing outright. Every pointer handler and the whole overlay are conditional on it.",
        "The guide cells' height is set inline as `gridTemplateRows: 100%` with stretch alignment, because it has to beat the row template's own start alignment without depending on which same-specificity utility Tailwind happens to emit last: a content-sized cell in a start-aligned grid is as tall as nothing.",
        "Track widths are measured after commit, not read during render, and only re-stored when they actually change.",
        "Below the desktop breakpoint every guide cell measures zero, and the edge lookup returns nothing on the first zero-width cell rather than reporting a false edge.",
        "The column set owns the tracks AND the labels, so a header can never name a column the grid has no track for. `labelOverrides` renames one for a single instance without forking the set.",
        "The drag is raw pointer events on the shell: window listeners, a 6px hit lane and a 3px threshold. There is no drag-and-drop library here and no Motion gesture.",
      ],
    },

    // ── Charts & metrics ──────────────────────────────────────────────────
    "project-details/chart-playground": {
      summary: "Try any chart kind, style and option on example data, with the same menus a data section editor uses.",
      usage: {
        use: [
          "Reviewing a chart change: switch data, kind and style, then work through Options and More to see each saved option live.",
          "Learning the saved view. Show saved view prints the exact record chat or a person would save for the chart on screen.",
        ],
        avoid: [
          "Comparing many variants side by side. The gallery pages lay every kind and option out at once: `project-details/chart-kinds` and `project-details/chart-options`.",
        ],
      },
      interaction: [
        { trigger: "Change the example data", result: "The chart keeps its kind, style and the options that still apply; a date range picker, measure picker, row picker or goal tied to the old data is dropped." },
        { trigger: "Options and More menus", result: "Checkbox and radio rows keep the menu open, so several options can be tried in one visit. Every change redraws the chart at once." },
        { trigger: "Card, 360px", result: "Draws the same chart at a card's width, to check label thinning and the header controls wrapping." },
      ],
      accessibility: {
        keyboard: [
          { keys: "Tab", result: "Moves through the controls, then into the chart: one stop per mark, or one stop for the whole plot past 200 points." },
          { keys: "Arrow keys, Home, End", result: "Move between readings inside the chart and announce each one." },
          { keys: "Escape", result: "Closes the tooltip, or the open menu." },
        ],
        semantics: ["The controls sit in a group labelled Chart playground controls. The example data, kind and style buttons name their current choice."],
      },
      implementation: [
        "Local state only. It edits a DataView in memory and never writes to a project.",
        "The Options menu is the editor's own ChartOptionsMenu and the chart is ChartCard, so this page cannot drift from what a data section shows.",
        "The More menu reaches only saved fields the editor menu leaves to chat: measures, legend, negative colour, points and the radial goal. The row picker is turned on from Options, as in a data section.",
      ],
    },

    "project-details/chart-kinds": {
      summary: "Every chart kind in every saved style, drawn from the same example data so styles are easy to compare.",
      usage: {
        use: [
          "Choosing a kind for the data: trend over time is a line or area, comparison is a bar, parts of a whole is a pie or a percent stack, a distribution is a histogram, daily activity is the calendar.",
          "Checking that a style change reaches every kind that offers it.",
        ],
        avoid: [
          "Looking up a single option such as labels or the tooltip. Those are laid out one group at a time in `project-details/chart-options`.",
        ],
      },
      implementation: [
        "The style list is read from the saved style census, so a new style appears here without an edit to this page.",
        "Indicator and market are retired kinds. Saved views that use them still render, so they stay on this page.",
      ],
    },

    "project-details/chart-options": {
      summary: "Each saved chart option on the kinds that use it: labels, tooltip, axes, formats, color, points, grids, highlight and pickers.",
      usage: {
        use: [
          "Seeing what an option does before turning it on in a section's Options menu or asking chat for it.",
          "Checking number formats: currency, percent, units, large numbers and dates each have a cell.",
        ],
        avoid: [
          "Trying combinations. `project-details/chart-playground` lets you stack options on one chart.",
        ],
      },
      accessibility: {
        semantics: [
          "Labels drawn on marks are skipped when they do not fit. The exact value is always in the tooltip, the spoken readout and the hidden table.",
          "Sign colors add color only. A negative value is still announced with its minus sign.",
        ],
      },
    },

    "project-details/chart-bar-corners": {
      summary: "How bar corners round at each thickness and in each layout: thin, wide, stacked, grouped, horizontal and negative.",
      usage: {
        use: ["Checking that a bar or column change keeps the value end rounded and the baseline square."],
        avoid: ["Rounding a chart mark by hand. Chart geometry owns the radius and reads its numbers from the radius tokens on the Radius foundation page."],
      },
      implementation: [
        "The radius steps down from the xs radius token: half of xs for bars at least 40px thick, a quarter of xs from 16px, and a sixteenth of the thickness on thinner bars. Corners use 100% smoothing (the app's squircle curve) and never exceed the bar's length.",
        "In a stack only the outermost visible segment is rounded, so hiding a series moves the rounded end to the new top.",
      ],
    },

    "project-details/chart-long-series": {
      summary: "How charts handle hundreds of points, many categories, missing values, and empty or invalid data.",
      usage: {
        use: [
          "Reviewing performance: the 600-point cells should scroll and scrub without lag.",
          "Checking empty and error copy before changing it. Each state has one message, drawn by the chart itself.",
        ],
      },
      accessibility: {
        keyboard: [
          { keys: "Tab", result: "A long series is one tab stop rather than one per point." },
          { keys: "Arrow keys, Home, End", result: "Scrub through every reading, including those thinned out of the drawn line." },
        ],
        semantics: ["The hidden table keeps every row, so a screen reader can read all 600 values."],
      },
    },

    "project-details/chart-card": {
      summary: "A chart with its title, an optional date range picker, measure picker with totals and row picker, and a trend line underneath.",
      usage: {
        use: [
          "Any chart a person explores by time window or by measure, such as daily visitors or revenue by region.",
          "Read-only pages: without a save handler the pickers still work but only change what this viewer sees.",
        ],
        avoid: [
          "A small inline trend. Use `project-details/chart-sparkline` or `project-details/chart-metric-tile`.",
        ],
      },
      interaction: [
        { trigger: "Choose a date range", result: "The chart and totals redraw for that window, which ends at the latest date in the data. A trend over dates compares the latest 7 days with the 7 before, whatever the range." },
        { trigger: "Press a measure button", result: "The chart draws only that measure; the button shows it is pressed." },
        { trigger: "Choose a row in the row picker", result: "Pins that category: a bar gets a dashed outline and a pie or donut slice moves out." },
      ],
      accessibility: {
        semantics: [
          "Measure buttons use aria-pressed and include their totals in the accessible name.",
          "The trend line announces up or down in words, not only with the arrow and color.",
        ],
      },
    },

    "project-details/analytics-hero": {
      summary: "An analytics summary with key numbers and a chart.",
      usage: { use: ["Use card or reader scale for authored analytics artifacts."], avoid: ["Adding local SVG geometry or a second category palette. ProjectCanvasChart and chart-colors own these facts."] },
      implementation: ["Authored values pass through analytics-adapter into typed records and a view configuration."],
    },

    "project-details/activity-rings": {
      summary: "Rings showing progress toward a goal.",
      usage: { use: ["Each ring has its own goal of 1; retain every category in the source."], avoid: ["Adding local SVG geometry or a second category palette. ProjectCanvasChart and chart-colors own these facts."] },
      implementation: ["Authored values pass through analytics-adapter into typed records and a view configuration."],
    },

    "project-details/chart-line-area": {
      summary: "A line or filled chart showing change over time.",
      usage: { use: ["Use reader scale for axes and keyboard selection, card scale for inert previews."], avoid: ["Adding local SVG geometry or a second category palette. ProjectCanvasChart and chart-colors own these facts."] },
      implementation: ["Authored values pass through analytics-adapter into typed records and a view configuration."],
    },

    "project-details/chart-sparkline": {
      summary: "A small trend line beside a number.",
      usage: { use: ["Use positive or negative sentiment; source values remain accessible."], avoid: ["Adding local SVG geometry or a second category palette. ProjectCanvasChart and chart-colors own these facts."] },
      implementation: ["Authored values pass through analytics-adapter into typed records and a view configuration."],
    },

    "project-details/chart-donut": {
      summary: "A ring chart showing parts of a whole.",
      usage: { use: ["Pair with a legend for category names; use bars for precise magnitude comparisons."], avoid: ["Adding local SVG geometry or a second category palette. ProjectCanvasChart and chart-colors own these facts."] },
      implementation: ["Authored values pass through analytics-adapter into typed records and a view configuration."],
    },

    "project-details/chart-stacked-bar": {
      summary: "A bar showing how a total is divided.",
      usage: { use: ["Source counts remain raw records; the renderer normalizes only the visual stack."], avoid: ["Adding local SVG geometry or a second category palette. ProjectCanvasChart and chart-colors own these facts."] },
      implementation: ["Authored values pass through analytics-adapter into typed records and a view configuration."],
    },

    "project-details/chart-bars": {
      summary: "Bars or columns for comparing values.",
      usage: { use: ["Negative values remain signed. Reader charts expose keyboard selection and source values."], avoid: ["Adding local SVG geometry or a second category palette. ProjectCanvasChart and chart-colors own these facts."] },
      implementation: ["Authored values pass through analytics-adapter into typed records and a view configuration."],
    },

    "project-details/chart-metric-tile": {
      summary:
        "A key number with its change and an optional trend line.",
      usage: {
        use: [
          "A row or grid of KPIs, where each tile is one metric.",
          "The compact form in a narrow slot. It steps the figure down and drops the footer.",
          "The stacked arrangement when the figure is long enough that an inline change chip would truncate it.",
        ],
        avoid: [
          "The lead metric of an analytics artifact, which `project-details/analytics-hero` draws together with the chart it belongs to.",
          "An unboxed figure inside other copy. `project-details/chart-metric-number` is the same lockup without the surface.",
          "A single tile on its own. The filled surface with no border is what makes a set read as a set; one of them just looks like a grey rectangle.",
        ],
      },
      responsive: [
        "Width comes from the parent grid; the tile can shrink below its own content rather than force the row wider.",
        "The label and the caption each truncate to one line. A long metric name loses its tail on screen, though the full text stays in the DOM.",
        "The compact form drops the footer entirely, so a sparkline or a caption disappears rather than compressing.",
      ],
      accessibility: {
        semantics: [
          "No role and no grouping. The tile is a plain container, so its three parts are announced as separate strings in reading order and nothing ties the figure to its label.",
        ],
        gaps: [
          "The focused treatment is a prop, not a focus state. The tile is not focusable, has no tab stop and cannot be reached by keyboard at all, so the ring can only ever be driven from outside: the state is available to a designer and not to a keyboard user.",
          "A selected tile has no `aria-selected` or `aria-current`, so the selection it depicts is invisible to a screen reader.",
          "The sparkline's direction is derived from the delta, not from the series it draws, so a tile whose spark disagrees with its delta announces the delta's direction.",
        ],
      },
      implementation: [
        'The surface is filled with no border, as defined by the component owner. It replaced a hairline plus a 1.2% tint, and re-adding a border to "define" the tile undoes the grouping the fill is there to create.',
        "The footer is an either/or in the render body and the sparkline wins. Passing both a series and a caption silently drops the caption.",
        "`focused` paints a 2.5px INSIDE stroke. An outside ring would grow the tile's box and nudge every neighbour in the row on selection.",
        "`accent` is required and is forwarded only to the sparkline, which accepts and ignores it. There is no accent axis to design against here.",
        "Sparkline sentiment is computed from `delta` and `lowerIsBetter` in this file, not inside the sparkline, so a tile with no delta draws its trend as positive.",
        "The component is documented with direct specimens. Check current imports before claiming a product usage; an analytics hero that mounts DeltaChip directly does not establish a MetricTile call site.",
      ],
    },
    "project-details/chart-metric-value": {
      summary:
        "A number with a short label or status mark.",
      usage: {
        use: [
          "A short value or caption that sits beside something else: a legend row, a comparison line, a footnote under a figure.",
          "A legend key, where the 6px jewel carries the series colour and the text carries its name.",
          "Anywhere a value needs a direction mark without a whole chip's worth of logic.",
        ],
        avoid: [
          "A percentage change you have as a number. `project-details/chart-delta-chip` picks the status, the ink and the spoken direction from the delta itself, and doing that by hand is how the arrow ends up disagreeing with the sign.",
          "The headline figure of a metric. That is `project-details/chart-metric-number`, which pairs a large value with this one.",
          "Body copy that happens to contain a number. Every status here is semibold tabular 12/16, which reads as data, not as prose.",
        ],
      },
      accessibility: {
        semantics: [
          "The direction glyph and the legend jewel are both `aria-hidden`. A screen reader hears only the text you passed as children.",
        ],
        gaps: [
          'Used directly, `higher` and `lower` announce nothing about direction: the arrow is decorative and there is no text equivalent. Only `project-details/chart-delta-chip` adds the spoken "up" / "down" / "no change", so a bare `MetricValue` with a status is a mark sighted readers get and others do not.',
          "The legend jewel's colour has no text equivalent either, so the pairing between a key and its slice is visual only.",
          "Sentiment is the `tone` colour alone. Nothing in this component announces whether a move was good.",
        ],
      },
      implementation: [
        "This primitive holds no sentiment logic. It paints the `tone` it is handed; the good/bad decision belongs to `DeltaChip`, and duplicating it at a call site is a second derivation of the same fact.",
        "`label` and `legend` force the muted ink and ignore `tone` outright, so a caller cannot tint a caption by accident.",
        "All five statuses reserve the same 12px mark box, which is why a figure does not shift sideways as a metric crosses the neutral threshold.",
        "A fall is the rise triangle rotated 180°, not a second path. Two paths would drift apart the first time either is retouched.",
        "The legend jewel is a 6px rounded span rather than an SVG. At that size a viewBox rounds visibly and the circle stops being round.",
        "The flat state represents a measured non-move. Its bar glyph distinguishes that from label, an unmeasured caption; keep the two states separate.",
      ],
    },
    "project-details/chart-metric-number": {
      summary:
        "A large number with its change beside or below it.",
      usage: {
        use: [
          "A metric's value and its change, as one unit.",
          "The stacked arrangement in a narrow column, where an inline chip would squeeze the figure.",
          "The figure on its own, when there is no change to report. The change slot is optional.",
        ],
        avoid: [
          "The boxed KPI with a label and a footer; that whole tile is `project-details/chart-metric-tile`.",
          "The lead figure at the top of an analytics artifact, which `project-details/analytics-hero` already owns along with its chart.",
          "A change with no figure to attach to. Use `project-details/chart-delta-chip` directly.",
        ],
      },
      responsive: [
        "Two fixed sizes, 20/25 and 24/30, both in rem. There is no breakpoint and no fluid step: the caller picks the size, usually via the tile's compact flag.",
        "The lockup can shrink below its own content, so in a tight column the figure is allowed to be clipped by the parent rather than forcing the row wider. Switch to the stacked arrangement before it gets that far.",
      ],
      accessibility: {
        semantics: [
          "Plain containers with no role, no heading and no grouping. The figure and its change are read as two adjacent strings.",
        ],
        gaps: [
          "Nothing associates the figure with the label above it: the label belongs to whatever wraps this, and there is no `aria-labelledby` between them. A screen reader hears three loose strings in reading order.",
          'The figure is passed in already formatted, so an abbreviated value announces as written: "48.2k", not "48,200".',
        ],
      },
      implementation: [
        "The owner currently uses fixed rem sizes for the two metric variants. Preserve those dimensions when changing documentation; a type-scale migration is a separate visual change.",
        "The figure is proportional numerals on purpose while the chip beside it is tabular. A large standalone figure reads loose in tabular, and a column of small changing values reads jittery without it.",
        "Inline alignment is bottom so the arrow follows the figure baseline. Keep this relationship when the value wraps or changes size.",
        "Outside this documentation site the only caller is `project-details/chart-metric-tile`. Treat a change here as a change to the tile.",
      ],
    },
    "project-details/chart-delta-chip": {
      summary:
        "Shows how much a value changed and whether it improved.",
      usage: {
        use: [
          "A period-over-period percentage change beside a figure.",
          "Metrics where down is the win (cost, latency, churn). Say so and the colour follows the outcome while the arrow keeps following the sign.",
          "Anywhere the same change appears twice, so the two never disagree about the colour.",
        ],
        avoid: [
          "An absolute change or a count. The chip always formats as a percentage to one decimal; for other text use `project-details/chart-metric-value` and pass your own string.",
          'A static caption such as "vs. last week". That is `project-details/chart-metric-value` in its label status.',
          "A legend key. Same primitive, legend status, which carries a colour jewel instead of an arrow.",
        ],
      },
      interaction: [
        {
          trigger: "A value crosses the ±0.5% threshold",
          result:
            "The arrow becomes a flat bar and the ink goes muted, in the same 12px box. Nothing moves, because a metric drifting around zero should not make the figure beside it twitch.",
        },
      ],
      accessibility: {
        semantics: [
          'An `sr-only` word precedes the figure, so the chip announces "up 12.4%", "down 8.1%" or "no change, 0.2%" rather than a bare number.',
          "The arrow itself is `aria-hidden`: the spoken word is the equivalent, not a second reading of the glyph.",
        ],
        gaps: [
          "Sentiment is colour only. A good fall announces exactly like a bad one, so a listener is told the direction and never whether it is the outcome you wanted.",
          "There is no spoken context for what the change is measured against. The comparison window lives in a separate caption that is not associated with this chip.",
        ],
      },
      implementation: [
        "Two independent axes decide the render: sign picks the glyph, sentiment picks the ink. `lowerIsBetter` swaps only the second, which is why negating the delta to change the colour also flips the arrow and starts lying about the data.",
        "`|delta| < 0.5` wins over both axes: the chip goes neutral whatever the sign, so a rounding wobble is not reported as a move.",
        "The formatting is fixed at one decimal on the absolute value. The sign never reaches the text. It is already in the arrow and in the `sr-only` word.",
        "The chip is a thin wrapper over `project-details/chart-metric-value` and owns no markup of its own. Anything about the glyph, the box or the type belongs in that primitive.",
      ],
    },

    "project-details/ranked-bars": {
      summary: "Dashboard rows ranked by how much of their limit they use, with the exact reading beside each.",
      usage: {
        use: ["Answering which measurement is closest to its limit, on the metrics and activity dashboards."],
        avoid: ["Comparing values without a shared limit. Use a bar chart in a data section; see `project-details/chart-kinds`."],
      },
      implementation: [
        "Rows over their limit take the negative ink through the chart's negative rows, so the color comes from the palette owner.",
        "With no rows it shows the dashboard's own empty copy, not the data section's prompt to add data in chat.",
      ],
    },

    "project-details/ladder-columns": {
      summary: "Measured load time on each hardware tier as columns, with that tier's budget as a line.",
      usage: {
        use: ["Showing one measurement across hardware tiers, each with its own budget."],
      },
      implementation: [
        "A composed chart with bars for the measurement and a line for the budget, with each reading also listed in words.",
        "A tier over its budget takes the negative ink through the chart's negative rows, as ranked bars do.",
      ],
    },

    "project-details/trend-panel": {
      summary: "How the app's own performance numbers moved across recorded builds, one small trend per metric.",
      usage: {
        use: ["The dashboard's history panel. It reads the metrics catalog itself and takes no settings."],
        avoid: ["A trend for a project's own data. Use `project-details/chart-card` with a date range."],
      },
      accessibility: {
        semantics: ["Each sparkline is hidden from screen readers; the words beside it state the same change correctly."],
      },
    },

    "project-details/metric-card": {
      summary: "One dashboard metric: its figure, how much of its budget it uses, a 7-day trend, and what to do about it.",
      usage: {
        use: ["A grid of dashboard metrics, one card each."],
        avoid: ["A KPI inside a project or artifact. Use `project-details/chart-metric-tile`."],
      },
      interaction: [{ trigger: "What to do", result: "Opens the metric's question, next step, caveat and a command to measure it again." }],
    },

    "project-details/threshold-plot": {
      summary: "A small track showing a reading against its budget, target and baseline in the metrics ledger.",
      usage: {
        use: ["One ledger row's reading against its limits, colored by the row's status."],
        avoid: ["Progress toward a goal in a project. Use a radial chart with a goal, shown in `project-details/chart-options`."],
      },
      accessibility: {
        semantics: ["The graphic has a title and a description that state the reading, budget, target and baseline in words."],
        gaps: ["Color alone shows the status; the ledger row states it in words beside the plot."],
      },
    },

    "project-details/d4-detail-row": {
      summary:
        "A project section's artifact or link row: source mark, name, and one line of provenance.",
      usage: {
        use: [
          "A project section's artifact and link rows, and any row that pairs a source mark with a title and a line of provenance.",
          "The plain form: you supply the leading mark yourself (`SourceGlyph` at 36px, or `TypeGlyphThumbnail` for an artifact authored here) and the open handler.",
        ],
        avoid: [
          "Putting the type glyph on the trailing edge as a stand-in preview. An empty trailing edge is the honest answer.",
          "Rows whose values must line up in columns. That is a table: `project-details/d7-resizable-table`.",
        ],
      },
      placement: [
        "The hover wash bleeds 16px past the text on both sides while the text stays on the section's content axis. That inset belongs to the CALLER, not to the row: this page and the Chats index sit on different content axes, so the shared row takes the bleed from the caller.",
        "The mark leads. The leading slot is what gives a column of rows one x-position top to bottom.",
      ],
      responsive: [
        "Title and subtitle each truncate to one line, so the row is a fixed two lines tall at every width and a column of them keeps one rhythm.",
      ],
      interaction: [
        {
          trigger: "Click anywhere on the row",
          result:
            "Opens the thing. A linked artifact opens its SOURCE in a new tab; everything else opens in place. Which one it is, is a property of the artifact, not of the call site.",
        },
        {
          trigger: "Hover the row",
          result:
            "When the caller supplies `actions`, they fade in over the trailing edge and the title's tail dissolves under them. Nothing moves: the cluster floats, so the row is the same shape hovered as at rest.",
        },
      ],
      accessibility: {
        keyboard: [
          {
            keys: "Tab",
            result:
              "One stop per row, on a bare control stretched across the whole row underneath the content.",
          },
          { keys: "Enter", result: "Opens it." },
        ],
        focus: [
          "The row lights its wash on focus as well as hover, so a keyboard reader sees the same band a pointer reader does.",
          "The focus ring is drawn on the stretched control and inherits the row's radius, so it outlines the row rather than a rectangle inside it.",
        ],
        semantics: [
          "The open control is one element in two tags: a link for an artifact that opens its source in a new tab, a button for one that opens in place. Both carry the same hook name.",
          "Its accessible name is the caller's `openLabel`. For an artifact card, `artifactOpenLabel(card, title)` is the one owner and answers it in three branches: a Drive-backed artifact opens its source in a new tab, a docking artifact says \"Open X\", and a reader-opened one says \"Open details for X\".",
          "Every leading mark is hidden from assistive technology. The row's own name already says what the thing is.",
        ],
        gaps: [
          "The control's label replaces the row's text for a listener, so the title is effectively heard twice in two wordings: once as the label, once as the row's own content.",
          "Nothing marks the rows as a list. They are siblings in a plain column, so a listener is not told how many there are or which one they are on.",
        ],
      },
      implementation: [
        "This file supplies only the details page's inset over the shared list row, which draws the slots. Do not fork the row here.",
        "The leading mark is 36px because that is the size the right panel's Key context rows draw. A Google Doc in a section and a Google Doc in the panel are the same object, so they get the same mark.",
        "The authored-here branch keeps the category glyph and only changes the face under it: the shared plate, at the 20px header tier rather than the plate's 16px. A monoline glyph inks nearly its whole viewBox where a brand logo leaves a margin.",
        "Fill and radius of the plate come from `@/lib/glyph-plate`. Declare neither beside it, and give a filled plate no hairline.",
        "The trailing controls are an OVERLAY, not a fourth slot, so they cost the title nothing at rest.",
        "The reveal is CSS on the row's own `data-trailing-*` attributes and must stay that way; a React hover state here would re-render the list on every pointer move.",
        "The row asks for `overlayHoldWash`, which the left panel's rows deliberately do not. Here the menu opens over empty canvas, so without the hold the row being acted on is the one row that looks untouched.",
      ],
    },
    "project-details/stage-detail": {
      summary:
        "The artifacts and actions within one project stage.",
      usage: {
        use: [
          "The reader body for a project lifecycle stage, inside the reader shell that supplies the width cap, the padding and the reveal context.",
          "Every stage at once. One component covers the plain list, the design thumbnails, core memory and both kinds of empty. There is no per-stage variant to pick.",
        ],
        avoid: [
          "The compact version of the same stage on the project overview. That is the stage card there, the card this reader opens from.",
          "A page or a modal of your own. Every block waits for the reader's own arrival before it fades in, so anywhere else the whole body sits invisible with nothing to say why.",
          "A row list you need someone else to see reordered. A drop is written to this browser only.",
        ],
      },
      placement: [
        "It is only the vertical stack inside an already-capped, already-padded column, so it has no width of its own to place.",
        "The rows are full-bleed: each pulls out 12px either side and pads it back, so the hover fill breathes past the text measure while the text itself stays aligned with the subheader above it.",
      ],
      responsive: [
        "A row's trailing actions are hidden until hover or focus, but on a coarse pointer they are permanently visible. That changes the row's resting composition, not just its hit area. A touch device sees a busier list than a desktop at rest.",
        "The chat-input options are one column and go to two from the small breakpoint, and each option holds a 44px floor so a finger has something to hit. The add button takes the same floor on a coarse pointer.",
        "A row's title and its context line each truncate to one line. The thumbnail and the action cluster keep their width, so the name gives way first.",
      ],
      interaction: [
        {
          trigger: "Click a row",
          result:
            "The artifact's own reader opens. A row whose artifact is an outbound source opens that URL in a new tab instead, and then the row has no Details action, because there is nothing in-app to show. An imported Google file is deliberately NOT one of those: it opens the docked live editor.",
        },
        {
          trigger: "Drag a row by its handle",
          result:
            "The list reorders and the new arrangement is remembered for this browser, per project and per stage. A stage with one item has no handle at all. There is nothing to reorder it against.",
        },
        {
          trigger: "Add or remove an artifact upstream",
          result:
            "The list re-seeds. A change of ORDER alone does not, because right after a drag that difference is the local order that was just applied and re-seeding would revert it.",
        },
        {
          trigger: "Open an empty stage",
          result:
            "One dashed slot and a hint, with the count row and the capabilities section both suppressed so the reader is as quiet as the overview card. Core memory is the exception: it keeps its own sources count and shows its connector copy instead of the dashed cell.",
        },
        {
          trigger: "A capability whose provider is not ready",
          result:
            "Its action button is disabled and its native tooltip says which provider is missing.",
        },
      ],
      accessibility: {
        keyboard: [
          {
            keys: "Tab",
            result:
              "Each row's open control first, then its trailing actions: the drag handle, then the menu. The row's own text is not a stop.",
          },
          {
            keys: "Enter / Space, on a row",
            result: "Opens the artifact, or its source in a new tab.",
          },
          {
            keys: "Space, on a chat input",
            result:
              "Toggles that input. The whole option row is the label, so the hit area is the row and not just the box.",
          },
          {
            keys: "Arrow keys / Enter / Esc, in a row menu",
            result:
              "Standard menu navigation, from the Radix primitive underneath the action cluster.",
          },
          {
            keys: "Alt + Up / Down, on the drag handle",
            result:
              "Moves the row one place and announces its new position. The order saves through the same owner as a drop.",
          },
        ],
        focus: [
          "Focus inside a row fills the row and reveals the trailing actions, so the actions are reachable without a pointer rather than only on hover.",
          "A focused chat-input checkbox rings the whole option row, not the box, which is what makes a 44px target read as one control.",
        ],
        semantics: [
          "The full-bleed control that covers a row is labelled with what pressing it does, so the row is not announced as an unnamed button. The visible title and context are separate text beside it, read as text.",
          "The chat inputs are a real fieldset with a visible legend, and each capability's status is a word rather than a colour.",
          "The drag handle is a real button with a name that says which artifact it reorders.",
        ],
        gaps: [
          "Nothing announces a pin, a move or an archive. The list is not a live region, so a change made through the row menu is discovered only on the next read.",
          "The reveal animates opacity and nothing else, so before the reader settles the whole body is invisible while still being in the reading order and still focusable.",
        ],
      },
      implementation: [
        "The row order is LOCAL state seeded from the stage and re-seeded only when the SET of ids changes. The ids are compared sorted so the test is order-independent, and the adjustment happens DURING render rather than in an effect, so there is no cascading pass.",
        "A drop derives the project id from the FIRST item, because a stage carries no project id of its own, and writes the id sequence to a per-project, per-stage key. The store re-hydrates against the stage's canonical order, so artifacts added later append rather than disappearing.",
        "Whether a row shows a thumbnail is derived from the stage's variant, not passed in. There is no prop to force one.",
        "The chat-input selector's PRESENCE is the toggle handler: without it the block does not render, whatever inputs the stage carries.",
        "Whether a row opens in-app or in a new tab is `outboundSourceLink`'s answer, owned by the right-panel capabilities module. A Drive-backed card deliberately returns nothing there so the panel can dock the live editor.",
        "Core memory is excluded from the list-empty test, which is why it keeps its subheader and its own empty copy while every other stage collapses to the dashed cell.",
        "Every block is a reveal with an explicit order, so the fade in is staggered temporally and never moves anything. Do not swap that for an offset. The reader's own expand is already carrying the eye.",
      ],
      dependencies: [
        {
          name: "motion: Reorder, useDragControls",
          href: "https://motion.dev/docs/react-reorder",
          role: "supplies the list reorder and the reflow animation. The row does not listen for drags itself. The handle starts the gesture through drag controls, which is what keeps the rest of the row clickable. Persistence, the handle button and the one-item rule are this repo's.",
        },
      ],
    },
    "project-details/project-stage-name-editor": {
      summary:
        "Rename a project’s stages.",
      usage: {
        use: [
          "The stage-name block in the project create and edit modals.",
          "Projects that have added stages of their own. Hand it those too and they are edited in the same grid and validated against the built-ins.",
        ],
        avoid: [
          "Relying on it to block a save. It only disables its own Done control; the modal around it is what decides whether Save is available.",
          "Adding or deleting stages. It renames what it is handed and nothing else. The edit modal owns creating and removing custom stages.",
          "A single rename in place. This is the whole set at once, presented as one field; for one editable value in a form use `ui/input` inside a modal field.",
        ],
      },
      placement: [
        "Sits in the modal's form as one field-level block: a heading and its help text on the left, the Customize / Edit / Done trigger pulled to the form's right edge, and the summary or the grid below both.",
      ],
      responsive: [
        "The field grid is auto-fit at a 12rem floor, so a wide modal lays the six names out three across and a narrow one drops them to a single column. There is no breakpoint. The grid finds its own count.",
        "The collapsed summary wraps rather than truncating. A team that renames every stage to something long gets three lines, not an ellipsis.",
        "Every name is capped at 48 characters at the field, so the summary line cannot grow without bound.",
      ],
      interaction: [
        {
          trigger: "Blank a name",
          result:
            "That field goes invalid and the line below reads that every stage needs a name. The trigger disables, so the block cannot be closed in a state that would save a nameless stage.",
        },
        {
          trigger: "Type a name another stage already has",
          result:
            "BOTH fields are marked invalid and the message changes to say names must be unique. Matching ignores case and surrounding spaces, and a blank name outranks a duplicate, so only one message shows at a time.",
        },
        {
          trigger: "Collide a custom stage with a built-in one",
          result:
            "Exactly the same duplicate error. Validation runs over one merged list, so the two sets cannot disagree about what is unique.",
        },
        {
          trigger: "Press the reset button",
          result:
            'The six built-in names go back to their defaults and focus jumps to the first field. Custom stages are untouched, which is why the label reads "Reset built-in names" once any exist.',
        },
        {
          trigger: "Add a custom stage while the built-ins are untouched",
          result:
            "The trigger changes from Customize to Edit, but no reset button appears. The reset is about built-in names, and none of them have been changed.",
        },
      ],
      accessibility: {
        keyboard: [
          {
            keys: "Tab",
            result:
              "Reaches the trigger first, since it precedes the grid in the reading order, then each name field in stage order, then the reset button.",
          },
          {
            keys: "Enter / Space, on the trigger",
            result: "Expands or collapses the grid.",
          },
          {
            keys: "Tab, while a name is invalid",
            result:
              "Skips the trigger. A disabled button leaves the tab order, so the way out of the expanded state is to fix the name.",
          },
        ],
        focus: [
          "Resetting moves focus to the first field rather than leaving it on a button that has just disappeared.",
          "The fields take the shared Input focus ring, and an invalid field keeps its destructive border while focused.",
        ],
        semantics: [
          "The whole block is a fieldset with a hidden legend, so the six fields are announced as one group and not as six loose inputs in the modal.",
          "Each field has its own hidden label, and the trigger declares both its expanded state and the region it controls. The same id is on the grid and on the collapsed summary, so the association survives the collapse.",
          "An invalid field carries the invalid state AND points at its own hidden reason, so the failure is attached to the field rather than only to the shared line at the bottom.",
          "That shared line is an alert, so the message is announced when it appears and not only painted red.",
        ],
        gaps: [
          "The hidden labels NUMBER the fields rather than naming them: a screen reader hears the third stage field, and which stage that is exists only in the value. Reordering the built-ins would silently renumber every label.",
          "The alert line is mounted and unmounted as validity flips, so a fast typist crossing in and out of an error can trigger repeated announcements.",
          "Nothing announces that the trigger has been disabled. It simply stops being reachable, and the reason is only in the alert line further down.",
        ],
      },
      implementation: [
        "Fully controlled. The value, the expanded flag and the custom stages are all props and the component holds no state of its own, which is why every branch is reachable from a specimen without a harness.",
        "Built-ins and custom stages are flattened into ONE list before validation, trimmed and lower-cased. Splitting that back into two passes is what makes a custom stage colliding with a built-in stop reporting as a duplicate.",
        "The trigger's Edit label fires on either branch, a renamed built-in OR any custom stage, while the reset button fires only on the first. Those are two different tests over the same data on purpose.",
        "`onChange` fires per keystroke and again on reset; any debounce belongs to the parent.",
        "`hasValidProjectStageNames` is exported from the same module and takes custom stage NAMES as a plain string array, not the id/title objects the editor takes. The modals build that array themselves.",
        "Reset focuses the first field through a zero-delay timeout, because the value it is focusing has to be committed by the parent's re-render first.",
        "`onCustomStageChange` is optional and its absence is silent: the custom fields still render and simply do nothing when typed into.",
        "Nothing third-party is imported here: the shared Button and Input, the stage-name module, and React.",
      ],
    },
    "project-details/project-summary-section": {
      summary:
        "A short AI summary of the project’s current state.",
      usage: {
        use: [
          "The AI summary block on the Core memory card, and the same summary again in the stage reader.",
          "Where the project's health belongs beside the words it describes: the pill lives here rather than in the project header.",
        ],
        avoid: [
          "A summary of anything but a project. The text is resolved by the project update owner, so this card, the project page and every Updates column say the same thing.",
          "Your own bulleted rendering in the reader. Expanded prose goes through the shared document renderer; a local list becomes a second reader typography.",
          "A block that must show something when there is no summary. This one renders nothing at all. Put the empty state in the card around it.",
        ],
      },
      placement: [
        "Compact, it is a bordered row inside the card body, and its hover wash bleeds past the body padding to the card edge while the text stays inset, the same full-bleed highlight the other card rows use.",
        "The edit control is out of flow at the top right so revealing it cannot change the text measure. When a provenance line is present, that line reserves room for it.",
      ],
      responsive: [
        "Compact clamps to six lines and offers no expand of its own. The reader is the expansion.",
        "The edit control is hover-revealed only on a fine pointer. On a coarse pointer it is always visible and grows to a 44px target.",
      ],
      interaction: [
        {
          trigger: "Hover the compact block",
          result:
            "The wash runs the full width of the card, so the summary reads as one of the card's rows rather than as a panel sitting on it.",
        },
        {
          trigger: "Press Edit in chat, reader only",
          result:
            "Puts a draft into the chat composer. It does not send it. The message waits for you.",
        },
        {
          trigger: "Change the health pill",
          result:
            "Writes through the workspace nav, so the project header and every other surface reading that status update with it.",
        },
        {
          trigger: "A human has edited the summary",
          result:
            'A line above it names them, and adds "Update available" once the project has moved on since that edit.',
        },
      ],
      accessibility: {
        keyboard: [
          {
            keys: "Tab, compact",
            result:
              "Reaches the health pill. It is a real button, so a card's click-to-open guard steps over it rather than swallowing the press.",
          },
          {
            keys: "Tab, reader",
            result:
              "Reaches the edit control, which reveals itself on focus rather than waiting for a hover it will never get.",
          },
        ],
        focus: [
          "Focus anywhere inside the section reveals the edit control and keeps it up while focus stays there.",
          "The control keeps its own ring, and it is never removed from the tab order while it is mounted: the reveal is opacity, not display.",
        ],
        semantics: [
          'The section is labelled "Project summary".',
          'Compact, "AI summary" is a styled paragraph and not a heading. Expanded, the document renderer makes it a level-3 heading, and that rank is fixed however deeply the host nests the section.',
          'The edit control\'s label names the project and says the edit happens in chat; the visible tooltip is only "Edit in chat".',
        ],
        gaps: [
          "The compact clamp is CSS. Every bullet is still in the DOM and still read aloud, so what a screen reader hears and what the eye sees do not match.",
          '"Update available" is plain text in a line that only exists when someone has edited the summary. Nothing announces that a summary went stale while the page was open.',
          "With no generated summary the whole section is absent: no message, no placeholder, nothing to announce.",
        ],
      },
      implementation: [
        "It returns null unless the stage carries a generated summary AND the project resolves, which is why an unconfigured stage is a legitimately blank specimen rather than a broken one.",
        "The edit affordance needs three things at once: expanded, the permission, and a composer in scope. With no `ComposerModeProvider` above it, `useComposerMode` returns null and the control never mounts. That is the usual reason it appears to be missing.",
        "The text comes from `projectUpdateText`, the single owner of the edited-versus-generated precedence. Do not restate that rule here; two derivations is the bug.",
        "It subscribes to the project-summary store, so an edit committed in chat repaints this block in place.",
        "The health pill is the project header's `StatusPill`, relocated because health is the AI's read on this summary. It is a real button, so a card's `closest(\"button\")` open guard already skips it.",
        "Editing hands a draft to the composer through `requestDraft`. Prefill only: this path must never send the message for the user.",
        "`bodyPadding` exists solely so the compact hover wash can cancel it and reach the card edge. It is ignored when expanded.",
      ],
      dependencies: [
        {
          name: "radix-ui: Tooltip",
          href: "https://www.radix-ui.com/primitives/docs/components/tooltip",
          role: "labels the edit control, through the app's Tooltip wrapper. Placement and dismissal are Radix's; the label and the reveal rules belong to this repo.",
        },
      ],
    },
    "project-details/b16-stage-definitions": {
      summary:
        "The names, colors, and starting text for project stages.",
      usage: {
        use: [
          "Any surface that has to show the six built-in stages in the same order with the same copy. The overview cards and the stage detail view both read from here.",
          "Deciding whether a stage is empty. Ask the shared emptiness rule; the answer is genuinely different for Core memory than for the rest.",
          "Naming a stage's Add affordance. The label here is both the button's tooltip and its accessible name.",
        ],
        avoid: [
          "Hard-coding a list of six stages. A project can carry stages of its own, so ask the project for its stage list and let the custom ones arrive with it.",
          "Reading the display cap as the number of rows a card will show. Curation and per-project compaction both run after it. Read the built stage's items instead.",
          "Treating a stage title as a constant. A project can rename any built-in stage, and the default here is only the fallback.",
        ],
      },
      accessibility: {
        semantics: [
          "This data is the accessible name for several controls. The Add label is read out verbatim, and the empty title and hint are the only text an empty stage has. Vague copy here is a vague screen-reader experience there.",
          "Each stage also carries coaching copy (what the stage is for, which agent does the work, what comes out of it). It is surfaced in the stage detail view, not on the card.",
        ],
        gaps: [
          "Every stage has an accent colour and no non-visual counterpart. Anything encoded in stage colour is invisible to a screen reader, so the title and copy must carry the meaning on their own.",
          "Nothing here describes a stage's position in the lifecycle: a listener is told the stage's name, not that it is the third of six.",
        ],
      },
      implementation: [
        "`STAGE_DEFS` in `src/lib/project-stages.ts` is the spine, in Figma order. Each def fixes the variant, accent, add label, empty copy, coaching copy, and which lifecycle sections feed it. Experiment merges the experiment and launch sections into one card.",
        "The variant is the render switch, not a style: `memory` draws the connector ribbon, `design` can promote a single prototype to a featured phone frame, `list` draws rows.",
        "`isProjectStageEmpty` is asymmetric on purpose. Core memory is empty only when it has no claims and every connector is disconnected; every other stage is empty when it has no items and no review input.",
        "The item cap holds one entry today: Build at ten. Design and Define are curated rather than capped, because a sample section has to show one clear idea: Design shows prototypes only, Define always leads with a PRD and a research report. One named sample project additionally shortens its list stages to a seeded four or five.",
        "Curation is display-only. The full set stays in the built stage map, so a downstream stage's chat inputs still see every upstream artifact.",
        'Order inside a stage is recency first, then the user\'s saved drag order on top of it. Curation picks within that order and re-sorts back into it, and it protects pinned artifacts. Pinning is the one explicit "keep this visible" a user can say.',
        "A design stage promotes a row to the featured treatment only when it holds exactly one prototype. Two prototypes and the stage goes back to plain rows.",
        "Custom stages carry a `custom-` id prefix and come from `src/lib/custom-stage-store.ts`, backed by localStorage per project. Seeding them from a specimen page would write into the user's real workspace state.",
        "The Core memory connector list is filtered once, where the stage is built, so the card ribbon, the floating source card, the detail counts and the Add flow all inherit the same gate.",
      ],
    },

    "project-details/b6-empty-action-cell": {
      summary:
        "An action to add the first item to a stage.",
      usage: {
        use: [
          "Any empty lifecycle stage. The overview card, the stage's own detail view and the project details page all render this same exported cell, which is what makes the three empty states identical.",
          'Copy that names the action rather than the absence. The two lines are the button\'s accessible name, so "Add context" works and "No context yet" does not.',
        ],
        avoid: [
          "A second dashed shell around the cell. An empty stage card already draws one with `project-details/b7-dashed-frame`, and two frames read as a nested box.",
        ],
      },
      placement: [
        "The cell bleeds outward past the card body's padding and re-adds it as inner padding, so its hover fill lines up with the populated rows above it while the copy stays on the card's content axis.",
        "The glyph slot sits on the trailing edge by default, because that is where a stage card's filled rows draw their type icon. The project details page passes the leading side instead, because its filled rows put the plate first and the glyph column must not flip sides between a filled stage and an empty one below it.",
        "The slot's radius follows that side, 8px leading and 10px trailing, so the dashed box stays concentric with whichever row shape it sits in.",
      ],
      responsive: [
        "Always exactly two lines tall: the title truncates and the description clamps to one line, so no stage name or hint can make one empty stage taller than another.",
      ],
      interaction: [
        {
          trigger: "Hover the cell",
          result:
            "The row takes the shared list-row wash, the dashed slot's stroke darkens, and the glyph rises from 55% to full opacity. The frame is never recoloured directly: the cell re-scopes the dash colour on itself and the nested frame follows.",
        },
        {
          trigger: "Click the cell",
          result:
            "Starts the stage's add flow. The click stops at the cell, so the stage card behind it does not also open.",
        },
      ],
      accessibility: {
        keyboard: [
          {
            keys: "Tab",
            result:
              "Reaches the cell as one button. There is nothing else inside it to stop on.",
          },
          { keys: "Space / Enter", result: "Runs the add action." },
        ],
        focus: [
          "A focus ring is drawn around the whole cell, and the native outline is suppressed in its favour.",
          "The read-only twin is a div with no focus behaviour at all, so a viewer without edit rights never lands on a control that does nothing.",
        ],
        semantics: [
          "The glyph slot is `aria-hidden`. Everything a listener gets is the two lines of copy, read title then description.",
          "There is no `aria-label`, on purpose: the visible copy is the name, so the two stay in agreement by construction.",
        ],
        gaps: [
          "The wash and the darker dash are `hover:` only. Tabbing to the cell draws the ring but leaves the slot at its resting colour, so the keyboard state is quieter than the pointer state.",
          "Nothing marks this as an empty state. A screen reader hears a button; that the stage is empty is carried only by the words, which is why the stage definitions' copy is the accessibility surface here.",
        ],
      },
      implementation: [
        "Exported from `empty-action-cell.tsx`. Its one product caller, `stage-detail.tsx`, resolves the glyph with `stageEmptyIcon(stage)`: `STAGE_EMPTY_ICON` keyed on the stage id, falling back to the layers icon for a custom stage.",
        "`stage-detail.tsx` passes `stage.guidance.action` as the title and `stage.emptyHint` as the description.",
                "Hover recolouring works by re-scoping `--dash-color` on the button, so `DashedFrame` needs no knowledge of hover and no prop for it.",
        "The click is `stopPropagation`ed because the card behind is both a click target and a drag source. Anything added inside this cell has to do the same.",
        "Every type size and gap is a `--stage-row-*` variable with the shipped value as its `var()` fallback, the same set the populated rows read, which is what keeps an empty row on the same rhythm as a filled one.",
      ],
    },
    "project-details/b7-dashed-frame": {
      summary:
        "The dashed outline used for empty slots.",
      usage: {
        use: [
          "Any surface that should read as a place for something rather than as a thing that exists.",
          "Over a host that can hold it. The frame lays itself over the host's whole box.",
        ],
        avoid: [
          "A native dashed border. It gives no control over dash length or gap (a 1px dashed border is a fixed row of tiny dots), and that control is the entire reason this component exists.",
          "A filled glyph plate. The plate's fill is its own division and it takes no outline at all.",
          "Recolouring per call site. Set the dash colour on the surface that contains it, as the empty cell does, so every dashed surface in the app moves together.",
        ],
      },
      placement: [
        "Absolutely inset over its host by half the stroke width, and sized to leave room for it, so the centred stroke lands fully inside the host on all four sides: no half-clipped edge, no bleed.",
        "The host has to be able to hold it, or the frame escapes upward and outlines the wrong box.",
        "The corner radius is given to it, not inherited. Match the host's own radius or the corners cut at a different curve than the thing they are framing.",
      ],
      responsive: [
        "The rect is 100% by 100%, so the frame tracks its host at any size and needs no breakpoint of its own.",
      ],
      interaction: [
        {
          trigger: "Hover the surface around it",
          result:
            "The stroke darkens over 150ms. The frame has no hover of its own: the ancestor re-scopes the dash colour and the stroke eases because it reads that variable.",
        },
      ],
      accessibility: {
        semantics: [
          "`aria-hidden` and non-interactive. It is decoration; the copy beside it is what says the slot is empty.",
        ],
        gaps: [
          "The dash is the only signal that separates an open slot from a filled one, and it is a low-contrast mix of the foreground. Nothing it encodes reaches a screen reader, so the surrounding text has to carry the meaning alone.",
        ],
      },
      implementation: [
        "Pure SVG, no hooks, no state, and deliberately NOT a Motion element: it rides a card's zoom morph as an inert child instead of adding a second projection.",
        "`rx`/`ry` are SVG attributes, not CSS. Safari does not reliably apply the CSS SVG-geometry properties, so geometry stays on attributes and only paint (stroke, dash, colour) comes from CSS.",
        "The inset and the viewport size are plain CSS `top`/`left`/`width`/`height` in `globals.css` under `.dashed-frame`, for the same Safari reason.",
        "All four `--dash-*` variables are published by the Overview › Project details › Dashed lines design-control folder (`use-stage-list-controls.ts`), each with the current baseline as a `var()` fallback so a surface that never mounts the panel paints identically.",
        "The resting dash length is the saved design default of 8px, not the 4px CSS fallback. A specimen page that does not publish the saved defaults will draw a visibly finer dash than the product.",
      ],
    },
    "project-details/b14-stage-row-actions": {
      summary:
        "An artifact’s menu, drag handle, and pin control.",
      usage: {
        use: [
          "Per-row controls on lifecycle stage rows, everywhere they appear: the stage card's preview rows, the details page's row grid, the reader's stage detail rows, and the design cards' top-right corner.",
          "Any row that needs those verbs: reorder, open details, fork, move to another section, archive, delete, pin.",
        ],
        avoid: [
          "Reordering the three per surface. `…` · grip · pin, left to right, on every surface a workspace object is drawn, so the same control is under the cursor wherever a user meets the rail; the grip sits in the middle because it belongs next to the thing it moves.",
          "Holding the pin lit to report that the artifact is pinned. All three are hover-only. A lone pin at the trailing edge reads as a control someone forgot to hide, and it costs the row a permanent bite out of its title; the state belongs in the row's meta line, where `StageArtifactRow` now says it.",
          "Mounting it bare on a row and expecting it to hide at rest. The hover-reveal contract belongs to `project-details/b15-trailing-action-overlay`, which is what normally wraps it.",
          "Building a lookalike cluster with sizes of your own. Take this one's, so every trailing control in the app reaches a 44px touch target at the same moment.",
          "Offering a section the artifact could not live in. The menu narrows the list it is given; a destination that would refuse the artifact must not be drawn, disabled or otherwise.",
        ],
      },
      interaction: [
        {
          trigger: "Pin or unpin",
          result:
            "The pin's fill crossfades in or out and the icon gives one quick pop. The glyph, its angle and its colour never change: only the fill says pinned.",
        },
        {
          trigger: "Press the drag handle",
          result:
            "The row starts reordering. The handle is mounted only when the parent list supplies a drag callback, and the parent owns the reorder controls: this cluster only starts them.",
        },
        {
          trigger: "Open the overflow menu",
          result:
            "The cluster stays revealed for as long as the menu is open, so the controls do not vanish when the pointer leaves the row to reach the menu.",
        },
        {
          trigger: "Move to section",
          result:
            "A submenu of the sections that would actually draw this artifact: the project's own list, its current section struck off, and every section whose contents it does not fit removed. Picking one files the artifact there and the row leaves this section on the next render.",
        },
        {
          trigger: "Reduced motion",
          result:
            "The pin's pop is skipped entirely and its fill switches with no transition. The state is the information; the pop is the flourish.",
        },
      ],
      responsive: [
        "Two sizes for two rooms: 28px buttons in card preview rows, 32px in reader detail rows, matching the type scale of each. Both become 44px on a coarse pointer, so the two sizes converge on one touch target.",
        "The size and gap are exported classes rather than literals, so a sibling cluster built from them takes the same coarse-pointer step at the same time.",
      ],
      accessibility: {
        keyboard: [
          {
            keys: "Tab",
            result:
              "Reaches each control in turn: the drag handle if it is mounted, then More, then Pin. Each is its own stop.",
          },
          {
            keys: "Space / Enter",
            result:
              "Activates the focused control. On More it opens the menu, whose arrow-key navigation and Esc dismissal come from the menu primitive.",
          },
        ],
        focus: [
          "Focus inside the cluster reveals it. The row's reveal rules key on `:focus-visible` within the actions, so a keyboard user can see the control they have landed on.",
          "All three buttons draw a focus ring at full ring opacity. The translucent step they used to use measured below 3:1 and cleared nothing at all in dark mode.",
        ],
        semantics: [
          "Every button carries an explicit label that names the row it acts on, whether reorder, more actions, pin or unpin, so three identical clusters in a list are not three identical announcements.",
          "The pin's label flips between Pin and Unpin with the state, so the meaning does not depend on seeing the fill.",
          "Each control also carries a tooltip, and the tooltip repeats what the label already says rather than introducing a second, different name.",
        ],
        gaps: [
          "The drag handle is a pointer affordance only. There is no keyboard route to reorder a row: the handle takes a focus stop, and its key events are stopped before anything can act on them.",
          "Pinning is announced only by the button's own label changing. There is no live region, so someone who pins from the keyboard is told nothing until they read the control again.",
        ],
      },
      implementation: [
        "Every control stops propagation on `onClick`, `onPointerDown` AND `onKeyDown`. The row underneath is both a click target and a drag source, so a control that only stops the click will still open the artifact on press.",
        "Archive, move and pin are written straight to the artifact store by this component. Only Details is a prop, so this cluster cannot be reused against a different data model without rewriting those three calls.",
        "The pin pop is two animations, not one keyframe array: Motion throws on a three-keyframe spring, so the pop to 1.18 runs first and the settle back to 1 is started from its completion callback. Both are stopped on cleanup.",
        "The pop skips the first mount by way of a ref, so a row that arrives already pinned does not animate on arrival.",
        "The pin wraps the shared `PinGlyph` at its canonical orientation, with scale bound to a motion value. Pinned state crossfades the fill of the same silhouette. Keep the drawing and orientation in the icon owner.",
        "The overflow menu's open state is local with no prop seam, which is why the open menu cannot be photographed on this page.",
        "Move writes through the same store call a publish does, and it stamps the same \"a person chose this\" mark. That is why a moved artifact is drawn in its new section even when that section's own curation would have skipped it. The menu's narrowing is therefore the ONLY gate: there is no second net downstream. `npm run test:stage-destination` asserts both halves.",
        "Which sections are offered is answered by one function over the card, not by the caller. A call site passes the project's whole list; a call site that pre-filtered would be a second, drifting copy of that rule.",
        "This file owns the artifact menu, drag and pin controls. StageRowActions arranges them in one row; callers own placement and surface.",
      ],
      dependencies: [
        {
          name: "radix-ui: DropdownMenu, through `@/components/ui/dropdown-menu`",
          href: "https://www.radix-ui.com/primitives/docs/components/dropdown-menu",
          role: "the overflow menu's trigger, portal, keyboard navigation and dismissal, plus the `data-state='open'` hook the row's reveal rules read. The items and what they do are this repo's.",
        },
        {
          name: "motion",
          href: "https://motion.dev/docs/react-motion-value",
          role: "the pin's scale motion value, the fill crossfade and the reduced-motion hook. The reorder this cluster starts is Motion's `Reorder` with drag controls, owned by the parent list. No drag library is involved on either side.",
        },
      ],
    },
    "project-details/b15-trailing-action-overlay": {
      summary:
        "Shows row actions when the row is in use.",
      usage: {
        use: [
          "A row whose controls should appear on use rather than sit on the page at rest: stage section headers, stage card preview rows, left-panel nav rows, space folder chips.",
          "A row too narrow to hold a permanent slot for its controls: the overlay floats over the content and carries the mask that hides what it covers.",
        ],
        avoid: [
          "A canvas row with the measure to hold the slot open. `ui/list-row` keeps its trailing actions IN FLOW for that reason: holding the slot is what stops the add-on outboard of it shifting when the controls appear.",
          "A control that reports state rather than offering an action. Hiding it hides the state; use the persistent opt-out described under implementation, which keeps the geometry and skips the reveal.",
          "Revealing the controls by overriding the opacity here. The row's state machine owns that and will win back on the next state change.",
        ],
      },
      placement: [
        "It floats at the trailing edge and supplies only that. How far in it sits is the row's decision, so the control rail lines up with that row's own padding.",
        "It makes its own stacking context, with the mask painted below the controls inside it, so nothing it layers can escape into the row.",
      ],
      responsive: [
        "The plateau (how much of the row's trailing edge is cleared behind the controls) is chosen by an attribute on the ROW, sized to the number of buttons. Pick the wrong one and the content fade stops short of the rail or overshoots it.",
        "The widest plateaus widen again on a coarse pointer, because the buttons themselves grow to 44px there.",
        "On a coarse pointer the overlay is revealed unconditionally. There is no hover to reveal it with, so hiding it would make the controls unreachable.",
      ],
      interaction: [
        {
          trigger: "Hover the row, on a fine pointer",
          result: "The controls fade in and become clickable together.",
        },
        {
          trigger: "Tab into the controls",
          result:
            "The same reveal, so the cluster is reachable without a pointer. A row can opt into revealing on any focus inside it, not just focus inside the cluster.",
        },
        {
          trigger: "Open a menu inside the cluster",
          result:
            "The reveal is held while the menu is open, so the controls stay put when the pointer leaves the row to reach the menu.",
        },
        {
          trigger: "Drag the row",
          result:
            "The row sets its dragging attribute and the controls stay revealed for the whole drag. This is also the only prop-free way to photograph the revealed state.",
        },
      ],
      accessibility: {
        focus: [
          "The reveal keys on `:focus-visible` inside the cluster, so a keyboard user sees the control they have reached. Without that rule the cluster would be focusable and permanently invisible.",
        ],
        semantics: [
          "The mask is `aria-hidden` and takes no pointer events. It is paint, and it says nothing.",
          "The overlay itself has no role and adds no labelling: it is a positioning shell, and the controls inside it own their own names.",
        ],
        gaps: [
          "At rest the overlay is transparent, not hidden. Its controls stay in the accessible tree and in the tab order at all times, so a screen reader reading the row straight through meets buttons that are not on screen. Pointer events are off, so they cannot be clicked while invisible: the tab order is the part that is not gated.",
          "Nothing announces that a row has hidden controls, and the reveal is pure CSS with no state to expose. A reader who cannot see it discovers the cluster only by tabbing into the row.",
        ],
      },
      implementation: [
        "The component is deliberately dumb: three nested boxes and nothing else. Every reveal, plateau, occlusion and colour rule is an ancestor selector in `globals.css` keyed on the row's `data-trailing-*` attributes, so those attributes go on the ROW, never on this overlay.",
        "The root ships `opacity-0 pointer-events-none` from the component itself. That is the rest state, not a bug, and it is why the resting specimen photographs blank.",
        "The mask span is mounted only when `maskClassName` is passed, and it lives INSIDE the transparent root, so it can never be visible before the rest of the overlay is.",
        "A `persistent` flag opts one cluster out of the reveal while keeping its geometry, for a control that reports state: a pinned folder's pin. A row can carry both kinds side by side: pin always lit, grip and menu on hover.",
        "No third-party dependency. The file imports React and the class-name helper only; the reveal is CSS and there is no animation runtime and no drag library here.",
        "Four files mount it: the stage section, the stage card preview, the sidebar nav primitives and the space folder chips. A change to the shell is a change to all four at once.",
      ],
    },

    // ── Artifacts on the canvas ───────────────────────────────────────────
    "project-details/artifact-meta": {
      summary:
        "Who created or updated an artifact, and when.",
      usage: {
        use: [
          "The reader, under the artifact itself, where provenance is the last thing read rather than the first.",
        ],
        avoid: [
          "A card. This band is the reader's; a card draws its own, much shorter, type line.",
        ],
      },
      accessibility: {
        semantics: [
          "Each avatar is a control named `{name} profile`, focusable and openable by keyboard. The profile card is not hover-only.",
        ],
      },
      implementation: [
        "Dates go through `formatTimestamp` from `@/lib/content`. It is the one owner, and a local `toLocaleDateString` here is how two surfaces start printing the same date differently.",
        "The trailing edge is a single slot: a source link when the card has one, otherwise the review-state pill. It is never both.",
        "`LifecycleContracts` appends rows for handoff, review packet, learning edge and lineage, and returns `null` when there are none, so the band does not reserve height for contracts most artifacts do not carry.",
      ],
    },
    "project-details/artifact-overflow-menu": {
      summary:
        "More actions for an artifact.",
      usage: {
        use: [
          "The per-artifact actions not worth a visible button: version history and fork.",
        ],
        avoid: [
          "Anything the reader is expected to do. A primary action belongs on the surface; a menu is the second tier.",
        ],
      },
      placement: [
        "The menu hangs from the trigger's trailing edge. It sits at the right of a card header, where a start-aligned menu would run off the surface.",
      ],
      accessibility: {
        keyboard: [
          {
            keys: "Space / Enter",
            result: "Opens the menu and focuses its first item.",
          },
          { keys: "Arrow Up / Down", result: "Moves between the two items." },
          {
            keys: "Escape",
            result: "Closes and returns focus to the trigger.",
          },
        ],
        semantics: [
          "The trigger is an icon-only ghost button named `More actions`, and the tooltip repeats those words rather than adding new ones.",
        ],
      },
      implementation: [
        "Version history calls `preventDefault()` on the item so the menu closes first and the panel opens after. Radix restores focus to the trigger as it closes; without the ordering, the menu and the panel fight over where focus lands.",
      ],
      dependencies: [
        {
          name: "radix-ui: DropdownMenu",
          href: "https://www.radix-ui.com/primitives/docs/components/dropdown-menu",
          role: "the menu, its keyboard model and its focus return. Note that it portals to the end of `document.body`, which is why an open menu photographs outside its cell.",
        },
        {
          name: "radix-ui: Tooltip",
          href: "https://www.radix-ui.com/primitives/docs/components/tooltip",
          role: "labels the icon-only trigger for sighted hover. The accessible name is on the button itself, so the tooltip is not carrying it.",
        },
      ],
    },
    "project-details/artifact-placement-flight": {
      summary:
        "Shows where a newly created artifact was placed.",
      usage: {
        use: [
          "The one-off flight that shows where a newly created artifact landed, when the destination is off-screen or otherwise not obvious.",
        ],
        avoid: [
          "Anything that needs to persist. It flies once, over everything, and is gone.",
        ],
      },
      placement: [
        "It covers the whole window, above every other layer, taking no clicks and saying nothing. It is a picture of a move, not a surface.",
      ],
      interaction: [
        {
          trigger: "The destination stage is outside the viewport",
          result:
            "It scrolls the stage to centre and re-measures a beat later, then aims at a real artifact row when one is actually reachable, and at the place that row will occupy when none is.",
        },
        {
          trigger: "The destination never appears",
          result:
            "The search gives up after one second and the flight ends anyway. A flight that cannot find its target must not leave a dead layer on top of the app.",
        },
        {
          trigger: "Reduced motion",
          result:
            "A 1px invisible element is rendered instead. It still moves focus to the destination and still completes. The flight is the flourish, arriving is the function.",
        },
      ],
      accessibility: {
        focus: [
          "It moves real keyboard focus to the destination row's first `button`, `a` or `[tabindex]`, with `preventScroll: true` so the focus does not fight the scroll it just performed.",
          "That focus move survives reduced motion and the give-up path. It is the only part of this component a keyboard reader ever experiences.",
        ],
        semantics: [
          "The travelling element is `aria-hidden`. Any announcement belongs to the destination the focus lands on.",
        ],
      },
      implementation: [
        "Scale is clamped to `[0.62, 1]`, so a small destination cannot shrink the flight into a dot on the way in.",
        "The destination is found by polling `[data-project-stage-id]` on rAF inside a layout effect. `destinationDelayMs` shifts the start of that poll; without it a still-mounting destination can burn the one-second budget before it exists.",
      ],
    },
    "project-details/automation-card-preview": {
      summary:
        "An automation’s schedule, conditions, and latest result.",
      usage: {
        use: [
          "The body of an automation artifact, in both the card and the reader.",
        ],
        avoid: [
          "A general-purpose status list. It draws watches, a threshold and a signal: the shape of a scheduled monitor, not of arbitrary rows.",
        ],
      },
      responsive: [
        "The threshold caps at 46% of the width and the signal takes what is left and truncates last. In a narrow column the signal gives way, because the threshold is the number the reader came for.",
      ],
      implementation: [
        "The two variants differ by one gap step: 3 in the card, 4 in the reader. Everything else is identical, which is what makes the morph a scale instead of a re-layout.",
      ],
    },
    "project-details/automations-overview": {
      summary:
        "Find scheduled agent tasks and filter by status.",
      usage: {
        use: [
          "The top-level Automations destination: every scheduled agent job across the reader's projects, plus the ways to start one.",
        ],
        avoid: [
          "A single project's automations. This one gathers every project's jobs into one list; a project's own jobs belong on that project.",
        ],
      },
      placement: [
        "Headerless, like the Area and product-group portfolio views, and anchored at the shared top offset inside an 880px column so its title lines up with the other top-level pages.",
      ],
      responsive: [
        "Suggestions are one column below `sm` and three from `sm` up. The list itself stays single-column at every width.",
      ],
      interaction: [
        {
          trigger: "More than seven results",
          result:
            "The list caps at seven and the rest reveal in a height accordion. Expansion is keyed to the exact filter-and-query pair, so changing either returns to the capped view with no reset effect and no extra render.",
        },
        {
          trigger: "Switch tab",
          result:
            "The search placeholder narrows with it, to `Search paused automations`, so the field reads as a search inside the tab rather than across everything.",
        },
      ],
      accessibility: {
        semantics: [
          "The search field's `sr-only` label is the same string as its placeholder and changes with the tab, so the field is never announced as a nameless box.",
          "The More toggle carries `aria-expanded`, so the accordion is announced as a disclosure.",
          "Suggestions is an `h2`. It sits directly under the page title, and a heading component that cost it two ranks would put a hole in the outline.",
        ],
        gaps: [
          "Run status is a colored dot and nothing else. Green, watch, breach and scheduled are four states, and the only announced difference between them is `Paused`, because only that one also prints a word.",
        ],
      },
    },
    "project-details/task-hero": {
      summary:
        "An interactive checklist at the top of a task.",
      usage: {
        use: [
          "A task artifact, wherever the analytics and prototype heroes would sit: at the top, above the prose.",
        ],
        avoid: [
          "Re-drawing the checklist. The hero shows the document's own list, made tickable, so the reader's to-do is verbatim the one the document holds.",
        ],
      },
      implementation: [
        "The root element type is chosen from `layoutId`: `motion.section` when it is set, a plain `section` when it is not. A hero with no card-side counterpart should get the plain one rather than a partnerless shared element.",
      ],
    },
    "project-details/task-checklist": {
      summary:
        "A task’s checkbox and assigned people.",
      usage: {
        use: [
          "The two shared parts a checklist is made of (the squircle check mark and the assignee facepile), so the card preview and the reader's list read as one system.",
        ],
        avoid: [
          "Drawing a tick or a facepile beside these. Two treatments for the same row is exactly what these exports exist to prevent.",
        ],
      },
      accessibility: {
        semantics: [
          "`TaskCheckMark` is `aria-hidden`. It is the non-interactive twin of the reader's real checkbox, and the row's own text already says whether the task is done.",
          "The overflow token is named `N more assignees: {names}`, so the hidden owners are readable without opening the roster.",
        ],
      },
      implementation: [
        "The tick is drawn at 72% of the box, so changing `size` scales the glyph with it instead of leaving a small tick in a large square.",
        "`TaskFaces` returns `null` with no members and otherwise delegates to the shared `Facepile`. The only thing it keeps of its own is the overflow label.",
      ],
    },
    "project-details/google-doc-object-card": {
      summary:
        "A Google Doc’s name, sync status, and link to the original.",
      usage: {
        use: [
          "A linked Google Doc as an object: its identity, its sync state, and the route out to the real file.",
        ],
        avoid: [
          "An artifact the workspace itself authored. With no outside file behind it there is nothing to attribute, and the card draws nothing.",
        ],
      },
      responsive: [
        "The reader variant's radius, padding, gap, glyph, title and meta sizes come from one defaults object (24 / 20 / 16 / 44 / 15 / 13), so a call site tunes the card as a set rather than a property at a time.",
      ],
      interaction: [
        {
          trigger: "Hover or focus the synced caption",
          result:
            "A card opens after 140ms with the exact last-synced time and a Sync now button. Its content stays hoverable, which is what makes that button reachable at all.",
        },
        {
          trigger: "Sync from the overflow menu",
          result:
            "The menu stays open while the sync spins. Closing it would take the spinner with it and leave the reader unsure whether anything happened.",
        },
        {
          trigger: "Press Sync twice",
          result: "The second press does nothing while the first is in flight.",
        },
        {
          trigger: "First paint",
          result:
            "The caption reads `Synced from Google Docs` with no age, and ages only after hydration. A relative time rendered on the server is already wrong by the time it reaches the browser.",
        },
      ],
      accessibility: {
        semantics: [
          "The synced caption is a real button with its own focus ring, not a span, so the hover card holding Sync now opens on focus as well as on hover.",
        ],
        gaps: [
          "That button's accessible name is the caption itself: `Synced 2 hours ago`. It says the state but not that there is a sync action behind it.",
        ],
      },
      dependencies: [
        {
          name: "radix-ui: HoverCard",
          href: "https://www.radix-ui.com/primitives/docs/components/hover-card",
          role: "the open delay, the portal and the positioning for the sync menu. Keeping the content hoverable, so it is a small menu rather than a tooltip, is this repo's decision.",
        },
      ],
    },

    "project-details/content-priority": {
      summary:
        "Collapses the left panel when page content needs more room.",
      usage: {
        use: [
          'Any question of the form "is this window too cramped to keep the chrome beside the canvas". This module is the only place that answers it.',
          "With all three widths read from ONE committed render: the window, the left panel's expanded width, and the docked right panel's width or zero.",
        ],
        avoid: [
          "Deciding how WIDE the left panel is. The panel has three viewport tiers of its own, and this rule consumes their answer rather than replacing it.",
          "Deciding whether the right panel auto-opens. That is a single viewport step the right panel owns, and it arrives here as an input rather than as a rule to restate.",
          "Hiding the floating context card. That auto-hide is a canvas measurement with its own owner in the project shell, and there is no viewport threshold in it.",
        ],
      },
      responsive: [
        "720px of canvas is the floor, inclusive: 720 fits, 719 does not. It is not a breakpoint. It is measured from three live widths, because the same 1280px window is roomy with the right panel shut and cramped with it open.",
        "It arbitrates only at 768px and up. Below that the panel becomes an overlay sheet, which costs the canvas no width, so there is nothing standing beside the content to yield. The rule still computes an answer down there, and the sheet shows whichever layer that answer selects, which at those widths is always the narrow rail.",
        "Counting only the panel's own resting width tiers and the sample user's saved override, no window from 980 to 2560 collapses with the right panel shut; the widest window that still does is 939px at the resting tiers and 976px with that override. That is the set the unit test walks, not the whole product. A panel dragged to its 440px ceiling collapses on any window under 1160.",
        "With the right panel open at its 420px default, a 1280px window leaves 572px of canvas and the panel collapses. On the regular panel tier the crossing sits at 1428px.",
      ],
      interaction: [
        {
          trigger:
            "Open the right panel, or drag it wider, on a window that was fine",
          result:
            "The left panel collapses as the canvas crosses the floor, during the drag rather than on release, because the rule watches the live drag width as well as the committed one.",
        },
        {
          trigger: "Narrow or close the right panel again",
          result:
            "The left panel does NOT come back. Narrowing the right panel was making room for the content; handing that room straight to the left panel would undo the gesture.",
        },
        {
          trigger: "Widen the window",
          result:
            "The panel comes back, but only if this rule is what collapsed it. A panel the user shut by hand stays shut.",
        },
        {
          trigger: "Collapse or expand the panel by hand",
          result:
            "The rule lets go. Whatever the user last said stands until the window crosses the floor again.",
        },
        {
          trigger:
            "Narrow the window back below the right panel's auto-open step",
          result:
            "The right panel closes and hands roughly 420px back, so the canvas fits again, and the left panel stays collapsed anyway, because re-expanding takes a WIDENING window and a narrowing one has given nothing. Deliberate: treating every stray resize as a request for the panel back is what this rule exists to avoid.",
        },
        {
          trigger: "Load a narrow window",
          result:
            "The first frame is already collapsed. The state is seeded synchronously from the live window rather than corrected after mount, so there is no load-time movement to watch.",
        },
      ],
      accessibility: {
        gaps: [
          "The panel can collapse out from under the reader with nothing announced. There is no live region anywhere in this path, so a screen reader user who resizes gets no signal that the navigation just changed state.",
          "There is no opt-out. A manual toggle overrules the rule, but only until the window next crosses the floor, and nothing in the module or the settings surfaces offers a way to switch the behaviour off.",
          "The floor is a fixed 720px of canvas and does not respond to the browser's text size, so a reader at a large zoom level crosses it at a window width the number was not chosen for.",
        ],
      },
      implementation: [
        "One call site: the project shell, the only place both chrome widths are in scope. It feeds a CONTROLLED sidebar provider, so this rule and the user's own toggle write the same state rather than two states that can disagree.",
        "The predicate takes the panel's EXPANDED width whatever state it is currently in. Feeding it the live width makes the answer depend on the thing the answer decides: collapse to gain room, now it fits, so expand, now it does not. That loop is why auto-collapsing layouts feel broken.",
        "Collapsing acts on a CROSSING of the predicate; re-expanding acts on its LEVEL, gated by a flag that only this rule sets and any manual toggle clears. A crossing test on both sides stranded the panel: a right-panel gesture spends the crossing, and the later widen then has nothing to fire on.",
        "The window's width is held as state rather than sampled inside the resize listener, because the other two numbers are DERIVED from it: the panel has viewport tiers and the right panel is clamped against the window. A listener that measured the window itself answered for a layout that never existed.",
        "The left panel's width is read through a ref, never as a dependency, so dragging the panel wider cannot make it slam shut under the cursor. The ref is filled by an effect declared BEFORE the evaluating one, because effects in one component run in declaration order within a commit. Reordering them makes the rule read the previous render.",
        "Three triggers, one evaluation. The viewport and the committed right-panel width arrive as dependency changes; a right-panel drag renders nothing, so it arrives as a subscription instead. A committed width of zero means no panel is docked on this surface, so a live drag width belonging to some other mount is ignored.",
        "The state machine is a pure function exported separately, so the contract is asserted without a DOM in `tests/unit/content-priority.test.ts`, with the effect ordering covered in `tests/dom-runtime/content-priority.tsx`. Change a branch here and those are the files that catch it.",
        "Nothing third-party is imported. It is React state, a resize listener and one subscription.",
      ],
    },
  }
