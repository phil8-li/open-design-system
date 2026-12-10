// Guidance for the `left-panel` group: Left panel, 29 components.
//
// See ds-guidance.ts for what may and may not live here. Do/Don't, anatomy,
// props and theming all have owners at the section call site and the type
// refuses them here on purpose. What belongs in this file is when to reach for
// the component, where it sits, how it holds up across widths, what it does
// when you touch it, how it is reached without a mouse, and what it is built on.
//
// WHAT THIS FILE DOES NOT SAY. The `ui` group documents the primitives these
// rows are assembled from, and a sentence that repeats one of them was deleted
// rather than shortened. The reveal of a row's trailing controls belongs to
// `ui/list-row` and is written down for this panel exactly once, under
// `left-panel/b12-trailing-cluster`. A press, a hover wash or a resting fill on
// a control belongs to `ui/button`. A clipped title that recovers itself
// belongs to `ui/truncated-title`, a turning disclosure arrow to
// `ui/animated-chevron`, an opening folder mark to `ui/folder-icon`, a hint
// bubble to `ui/tooltip`, and a menu surface to `ui/dropdown-menu`. What is
// left here is what only the left panel knows.
//
// ORDER MATCHES THE PANEL. The entries below run in the order
// scripts/ds-nav-folders.mjs lists them, under the same folder banners, so the
// file a writer opens and the nav a reader walks are one sequence. Moving an
// entry between folders is an edit to that table, not to this file.

import type { DsComponentGuidance } from "../ds-guidance"

export const DS_GUIDANCE_LEFT_PANEL: Record<string, DsComponentGuidance> = {
  // ── Panel shell ───────────────────────────────────────────────────────
  "left-panel/b1-panel-shell": {
    summary:
      "The full-height container for the left panel.",
    usage: {
      use: [
        "Mounting the panel outside the app layout: a documentation cell, a test harness. The shell is the part that needs a host with a real height.",
      ],
      avoid: [
        "A floating or inset panel. The app pins the panel to the window edge, so the other two looks have no live caller behind them.",
        "Anything about how the rows inside it are coloured. That is one shared set of variables, at `left-panel/a6-background`.",
      ],
    },
    placement: [
      "The panel runs the full height of the window and paints over whatever is beneath it. A host that sizes itself to its content will not clip it, so give the host a real height of its own.",
    ],
    responsive: [
      "The desktop panel starts at `md`. Below that the whole shell is swapped for a Sheet at `18rem`, so a rule written against `[data-slot='sidebar-container']` does not apply on a phone at all.",
    ],
    implementation: [
      "The container is `absolute inset-y-0 h-svh` inside the provider's own `relative` root, which is why an auto-height host does not clip it.",
      "The gap element DOES animate, on the same spring as the panel. The gap holds the canvas's layout width and the container holds the panel's painted width, and both read one motion value through the same `calc`, so the canvas's left edge and the panel's right edge are the same number on every frame. This line said the opposite until 18 Aug 2026, describing an approach that had already been reverted.",
      "Do not pin the gap to buy back layout cost. It was tried: the canvas laid out once and profiled better, but pinning does not remove the 201px the canvas has to travel, it spends it all on frame one, where the eye is. Every word teleported and re-wrapped, then the panel took ~700ms to catch up. `npm run verify:panel-collapse-pace` fails the build for it now.",
      '`collapsible="none"` is a different path entirely: it returns a plain div with no motion values, which is what a sticky-document page mounts.',
      "Four attributes carry every downstream branch: `data-state`, `data-collapsible`, `data-variant`, `data-side`. Read those rather than threading a duplicate prop down.",
      "`--sidebar-width` belongs on the provider's wrapper, which is also where the resize drag writes it. Set it lower and the next drag overwrites it.",
      "`AppSidebar` pins the `sidebar` variant, so the `floating` and `inset` glass paths have no live caller.",
    ],
  },
  "left-panel/a1-collapse-state": {
    summary:
      "The left panel shown expanded or as a narrow icon strip.",
    usage: {
      use: [
        "Working out what a destination looks like in BOTH panel widths. Anything added to the expanded panel needs an answer in the rail, because the rail is not a truncation of the panel. It is a second layer with its own cells.",
      ],
      avoid: [
        "Treating collapsed as a hidden panel. Nothing unmounts; the rail is a peer layer that is always in the DOM.",
      ],
    },
    interaction: [
      {
        trigger: "Collapse or expand",
        result:
          "The two layers crossfade off one shared progress value while the container's width springs. Neither layer mounts or unmounts, so no row replays its entrance on the way back.",
      },
      {
        trigger: "Click a destination in either layer",
        result:
          "The width does not change. Only the rail's header cell reopens the panel; a destination navigates and leaves the width alone.",
      },
    ],
    responsive: [
      "Below `md` there is no rail at all. The whole panel is replaced by a Sheet, and the canvas header's `LeftPanelToggle` is what opens it.",
    ],
    accessibility: {
      semantics: [
        "The inert layer carries `aria-hidden` and `inert`, so assistive tech and the tab order see exactly one panel even though two are painted.",
      ],
    },
    implementation: [
      'Address the visible layer through `[aria-hidden="false"]`. Both layers are always mounted and the EXPANDED one comes first, so a bare descendant selector hits the inert one.',
      '`AppSidebar` hardcodes `variant="sidebar"` and `collapsible="offcanvas"`. The rail is painted by that file, not by the primitives\' `collapsible="icon"` branch, so none of the `group-data-[collapsible=icon]:` classes in `ui/sidebar.tsx` fire here.',
      "Panel entrance is rewritten to `{ ...entrance, enabled: false }` inside AppSidebar, so the panel is settled on frame 1 whatever a caller passes.",
      "The panel edge and the content canvas beside it read as one edge, so they are computed as one: `gapProgress` and `gapWidth` at `ui/sidebar.tsx:476-477` derive both from the same motion value through the same expression. Two timelines landing on the same geometry still leave a visible band mid-flight. `npm run verify:panel-collapse-pace` holds the shape and runs in `prebuild`; the measured price list is in the comment above `gapProgress`.",
    ],
    dependencies: [
      {
        name: "motion: useTransform",
        href: "https://motion.dev/docs/react-use-transform",
        role: "derives both layers' opacity from the single collapse progress value. One value, two readings, which is why the layers cannot drift apart.",
      },
    ],
  },
  "left-panel/a6-background": {
    summary:
      "The left panel’s background, selection, and focus colors.",
    usage: {
      use: [
        "Changing what the panel and its rows look like under a theme. Re-point this one set of colours and every row highlight in the panel follows.",
      ],
      avoid: [
        "Recolouring a single row. The rows all read this set, so a local override is a second answer to a question that already has one.",
      ],
    },
    implementation: [
      "The scope class is `.workspace-themed-sidebar`, applied twice: on `<Sidebar>` and on the inner layer wrapper. It is a token scope, not a look; paint added to it lands in both places.",
      "`--sidebar-accent` is the CONTENT CANVAS colour, not an accent hue. A selected row is meant to read as a notch cut through the panel to the page behind it, so re-pointing it at a tint breaks the idea rather than restyling it.",
      "`--sidebar-ring` is derived against the chrome background rather than the accent's foreground, because the ring paints outside the border box, on the panel. Swapping it for a foreground token loses the ≥3:1 guarantee on every theme at once.",
    ],
  },
  "left-panel/a7-scrollbar": {
    summary:
      "Scrolling within the left panel, with the scrollbar hidden.",
    usage: {
      use: [
        "Deciding whether a new scroller inside the panel should paint a bar. Neither the panel's content scroller nor the rail's does.",
      ],
      avoid: [
        "Assuming the panel cannot scroll because no bar is visible. It scrolls; it just never draws one.",
      ],
    },
    implementation: [
      "`SidebarContent` is `overflow-auto` and carries `.no-scrollbar`.",
      "Home owns the hierarchy and Recent projects is flat. Rail overflow must still let folder peek cards escape without clipping.",
    ],
  },
  "left-panel/a8-persistence": {
    summary:
      "Remembers the panel’s width, row order, and open state.",
    usage: {
      use: [
        "Understanding why a panel specimen can differ between two machines. Everything the panel restores is stored in the browser, on the same origin.",
      ],
      avoid: [
        "Writing any of it from a documentation or test route. This is the reader's real workspace state, and seeding it reorders the actual product.",
      ],
    },
    implementation: [
      "The `sidebar_state` cookie is written by `SidebarProvider.setOpen` on every toggle. The write sits AFTER the controlled/uncontrolled branch, so supplying `open` does not bypass it. Nothing reads the cookie back, in the app or here, which is why a collapsed panel does not survive a reload. Specimens are pinned open and never call `setOpen`, so they do not write it; the docs chrome's own panel does, harmlessly.",
      "Everything the panel actually restores lives in localStorage. The three tree keys this section used to list are read only by the retired tree modules. Nothing the panel renders today depends on them; do not add a reader back.",
    ],
  },
  "left-panel/b15-resize-handle": {
    summary:
      "Drag the panel’s edge to resize it, or click to collapse it.",
    usage: {
      use: [
        "Letting the reader set the panel width. A panel that should not be resizable leaves the strip out rather than disabling it.",
      ],
      avoid: [
        "Giving it a painted surface at rest to make it discoverable. The cursor is the affordance; a visible strip would put a vertical rule down the panel edge that the design does not have.",
      ],
    },
    interaction: [
      {
        trigger: "Drag",
        result:
          "The panel tracks the pointer live, frame by frame, and the width is committed once on release rather than on the way.",
      },
      {
        trigger: "Click without moving",
        result:
          "The panel collapses. Resize and collapse are one control, which is why the same strip carries two cursors.",
      },
    ],
    responsive: [
      "It returns `null` below `sm`. There is no width to set on a Sheet, and an 8px strip is not a touch target.",
    ],
    accessibility: {
      keyboard: [
        {
          keys: "Arrow Left / Arrow Right",
          result: "Nudges the width by 16px.",
        },
        { keys: "Home / End", result: "Jumps to `min` / `max`." },
        {
          keys: "Enter / Space",
          result:
            "Collapses the panel, the same thing a click without a drag does.",
        },
        {
          keys: "Any resize key, while collapsed",
          result:
            "Expands the panel instead. There is no width to nudge until it is open.",
        },
      ],
      focus: [
        "Focus is the one painted state: a 2px centred hairline in `--sidebar-ring`, transparent otherwise. A tab stop that paints nothing cannot be found, and this is the only route to the width without a pointer.",
        "A hairline rather than a ring, because the strip is 8px wide and a ring would draw half of itself over the content beside the panel. The box sits fully inside the panel, so the hairline lands on chrome, the ground `--sidebar-ring` is contrast-checked against.",
      ],
      semantics: [
        'Expanded it is `role="separator"` with `aria-orientation="vertical"`, `aria-label="Resize sidebar"` and `aria-valuenow/min/max`, so the announcement says what the width became.',
        'Collapsed there is no width, so it drops the value and becomes a plain button labelled "Expand sidebar" rather than claiming a value it has not got.',
        "It used to carry `tabIndex={-1}` on the argument that it merely duplicates the keyboard-reachable collapse trigger. That was true of the collapse and false of the WIDTH, which had no keyboard route at all. That is why it is a tab stop now.",
      ],
    },
    implementation: [
      "The drag writes `--sidebar-width` live onto the provider's wrapper, so the panel tracks the pointer without a React commit per frame. `onCommit` fires once, on pointer-up, with the clamped width.",
      "`min` and `max` are required; AppSidebar defaults them to 220 and 440. Supplying `onCommit` is also what makes AppSidebar render the handle at all, which is how a panel opts out of being resizable.",
    ],
  },
  "left-panel/b16-sidebar-trigger": {
    summary:
      "Opens or closes the left panel.",
    usage: {
      use: [
        "The in-panel switch that closes the left panel, and the same drawing the rail's header mark swaps to.",
      ],
      avoid: [
        "A resting fill behind the glyph to say the panel is open. The pane inside the drawing carries that, and this control cancels the fill `ui/button` would otherwise hold.",
        "A brighter ink on hover. The resting ink is already the strongest the theme has, so there is no tier above it to move to.",
      ],
    },
    interaction: [
      {
        trigger: "Toggle",
        result:
          "The glyph's pane wipes rather than crossfading, and it wipes the way the panel moves: out from the box's left edge to the divider on expand, back on collapse. Only the pane's inner edge travels, so the left glyph animates width alone.",
      },
      {
        trigger: "Double-click, reversing mid-flight",
        result:
          "The reversal carries one velocity. Both panel glyphs read a single pane-progress spring rather than two animations sharing a token, so the pane cannot come apart from its own edge.",
      },
    ],
    accessibility: {
      semantics: [
        'Icon-only, with an `sr-only` "Toggle sidebar". A call site that means something narrower (the identity row\'s "Collapse panel") overrides it with `aria-label`.',
        "`aria-keyshortcuts` is not consumed by this component. The ⌥⌘B handler lives on `SidebarProvider`; the attribute exists so the announcement matches the real binding.",
      ],
    },
    implementation: [
      "It is a bare glyph, so it wears `data-icon-button=chrome` (`--sidebar-foreground`), not the header tiles' `--sidebar-tool-foreground`, which is picked against a tool surface this control never paints. Any new icon action on this chrome declares the shared chrome tone. `test:icon-button-ink` discovers raw controls; `verify:chrome-glyph-ink` pins the three collapse/expand controls.",
      "Do not reach for `--sidebar-tool-hover-foreground` here. `--sidebar-foreground` is already the full white or full black the theme chose, so that token does nothing in 37 of the 44 theme and appearance pairs and flips the glyph to the opposite ink in the other 7.",
      "The ghost Button's `aria-expanded:bg-muted` is overridden. The identity row passes `aria-expanded` permanently, so the inherited fill read as a resting selection.",
      "The shared icon-action stylesheet owns ink in every interaction state. Caller classes control layout and surfaces.",
      "The pane width is clamped at 0: `motionTokens.snappy` carries a 0.08 bounce that undershoots, and a negative `width` is invalid.",
    ],
    dependencies: [
      {
        name: "motion: useSpring",
        href: "https://motion.dev/docs/react-use-spring",
        role: "drives the one pane-progress value both panel glyphs read. The drawing, the wipe direction and the clamp are this repo's, in `src/components/icons/panel-glyph.tsx`.",
      },
    ],
  },
  "left-panel/left-panel-toggle": {
    summary:
      "Opens the left panel when the window is narrow.",
    usage: {
      use: [
        "Nothing new. This is the canvas-header copy of the panel switch, and it survives for ONE case: viewports below `md`, where the panel is a Sheet with no rail behind it.",
      ],
      avoid: [
        "Treating it as the collapsed panel's home on the web. The switch belongs to the panel: the identity row holds it while the panel is open, and the rail's mark takes the job while it is collapsed.",
        "Restoring it on the Mac shell. The native chrome already puts a Toggle panel button beside the traffic lights, a row above and to the left of where this one would sit.",
      ],
    },
    interaction: [
      {
        trigger: "Toggle",
        result:
          "The label and the glyph's pane flip together. The drawing never changes and no button fill appears. A surface behind the glyph would be a second, slower signal saying what the pane and the panel already say.",
      },
    ],
    responsive: [
      "It mounts unconditionally and CSS decides: hidden at 48rem and above on every shell, and hidden at every width on the Mac shell. Mounting it either way is what keeps the header's leading cluster and its keyboard order from restructuring mid-toggle.",
    ],
    accessibility: {
      semantics: [
        'The accessible name flips between "Expand panel" and "Collapse panel" alongside `aria-expanded`, so the state is carried by the label and the attribute rather than by the glyph alone.',
        '`aria-keyshortcuts="Alt+Meta+B Alt+Control+B"` matches the binding the sidebar provider owns, and the tooltip prints the same chord.',
      ],
      gaps: [
        "It keeps the resting fill a ghost button holds while it is expanded, which the in-panel trigger explicitly cancels. In its one live case (below `md`, panel open) that reads as a selected button rather than a switch. See `ui/button`.",
      ],
    },
    implementation: [
      "Read the panel through `useOptionalSidebar()` and render null when there is none. The card reader wears this same header and mounts as a SIBLING of the sidebar provider, so the throwing hook would take the whole reader down.",
    ],
  },
  "left-panel/right-panel-toggle": {
    summary:
      "Shows or hides the right panel.",
    usage: {
      use: [
        "Opening and closing the right panel, and reserving its seat in a header that shares the band.",
      ],
      avoid: [
        "Putting the switch in a page header's trailing cluster. That header sits in a flexible column, so opening the panel shrank the column and dragged the button ~300px to the left, out from under the pointer that had just pressed it.",
        "A close control inside the panel. The seat is the only switch: one control, one place, one label that flips. There is no X.",
        "Hand-writing the open state's grey. It comes from `HEADER_TOGGLE_ON` in `lib/header-toggle-state.ts`, the same value the context-card toggle in the header beneath uses.",
        "Rendering the switch in its seat while the panel is shut, or holding a hole for it in a page header. With no cluster around it, a glyph alone in an empty canvas corner is a stray mark, and an invisible one still eats the clicks meant for the action beside it. Shut means absent: no paint, no hit area, no reserve. A host that lays the switch inside a visible cluster renders the bare `RightPanelToggle` instead of restyling it. Two hosts do: the floating chat window, and the Note page header, whose trailing cluster (the save status) ends on the seat's own coordinates.",
        "Copying the Note header's shut-state switch to another page header without its canvas rules. `NoteCanvas` paints the header's switch only once the panel takes no width (`RightPanel`'s `onCollapsedChange`); until then the seat keeps the same button, reading \"Show panel\" (`RightPanelToggleSeat`'s `present`). It also hands focus across each swap. Without those, the switch slides ~300px under the pointer on close and drops keyboard focus on open and close.",
      ],
    },
    interaction: [
      {
        trigger: "Toggle",
        result:
          "Four things change at once: the label, the glyph's pane between outline and filled, the ink between the two neutral tokens, and the button's own surface, which takes the container fill while the panel is open.",
      },
      {
        trigger: "Rest, panel closed",
        result:
          "The seat renders nothing, and the page's trailing actions end on the same right inset as every other edge. ⌥⌘. opens the panel, which is what brings the switch back; a section's open-in-panel, an artifact and the chat window's own switch do the same. The Note page is the exception: its header's trailing cluster shows the bare switch at the seat's coordinates.",
      },
      {
        trigger: "Hover while open",
        result:
          "Nothing moves. The open appearance already holds both the stronger ink and the fill the hover would have brought, so pressing never introduces a third shade.",
      },
      {
        trigger: "Open the panel on a page whose header shares the band",
        result:
          "The reserved hole folds to zero and the header's actions travel out to the same inset every other edge uses.",
      },
    ],
    placement: [
      "It is canvas chrome in a fixed seat at the canvas's top-right corner, at the same coordinates in both states. The seat's inset mirrors the header's own right inset across the breakpoints, so tuning the header padding moves the switch with the cluster it terminates.",
      "The seat needs a positioned ancestor whose right edge IS the canvas's right edge, and a page header that shares the band has to stop its own actions one seat short.",
    ],
    accessibility: {
      semantics: [
        'The name flips between "Show panel" and "Hide panel", and `aria-pressed` carries the state, so the switch does not rely on the fill or the filled pane to say which way it is set.',
      ],
      focus: [
        "The band around the seat does not take pointer events; only the button does. Focus lands on the button itself, and the ring is the Button's own in both states.",
        "Nothing invisible is left in the tab order: a shut panel has no switch to focus. The chord carries the keyboard instead, announced through `aria-keyshortcuts` on the open switch and printed in its tooltip.",
      ],
      gaps: [
        "⌥⌘. is discoverable only from the open switch's tooltip, which is the one place it cannot help: a person who has never opened the panel has nothing to read it on. The tooltip also prints one platform's chord, like every other hint in the app.",
      ],
    },
    implementation: [
      "`RIGHT_PANEL_SEAT_POSITION` goes on a child of a positioned element whose right edge is the canvas's; `RIGHT_PANEL_SEAT_CLEARANCE` is what a header sharing the band uses to stop short of it. The inset mirrors `--header-inset-right`.",
      "Inside that band, render `RightPanelSeatBox` rather than a hand-rolled `pointer-events-auto` wrapper. It owns the pointer events, the shut-means-absent rule and the chord claim, so a host with its own animated chrome (the card reader) cannot end up with a corner that behaves differently from the canvas seat.",
      "Mount the seat in BOTH states even though it draws nothing while shut. That mount is what holds the host's place in the shortcut stack; skipping it when closed would take the chord away exactly when it is the only door.",
      "Page headers hold no reserve for the switch. `RightPanelSeatSpacer` and its `hidden`/`leadingGap` props are retired: the hole existed so a shut switch would not sit on the header's last action, and a shut switch no longer exists. `RIGHT_PANEL_SEAT_CLEARANCE` stays for the panel's own header, which shares the band with a live switch.",
    ],
    dependencies: [
      {
        name: "motion: animate on width",
        href: "https://motion.dev/docs/react-animation",
        role: "folds the reserved seat away when the panel opens. The seat geometry, the clearance steps and the reduced-motion branch are this repo's.",
      },
    ],
  },

  "left-panel/sidebar-search": {
    summary:
      "Opens search for projects, chats, and artifacts.",
    usage: {
      use: [
        "The expanded left panel's search entry, sitting first in the nav list above Explore.",
      ],
      avoid: [
        "A search field. This is a button that opens `modals/workspace-search-modal`; there is no input and no query state anywhere in it.",
        "Any other nav row that wants a shortcut chip. Those are built from `left-panel/b3-quick-link-row`, which takes a glyph, a label and a shortcut of its own.",
      ],
    },
    placement: [
      "First in the panel's nav list. It wears the shared quick-link row box, so its glyph sits in the same footprint as a folder glyph and its label starts on the same vertical as the folder labels beneath it.",
    ],
    responsive: [
      "The label truncates and the row takes its width from the panel, so dragging the panel narrower shortens the word Search rather than pushing the ⌘K chip off the end.",
      "The glyph and the chip never shrink. The icon box tracks the folder icon's size through a custom property, so retuning folder rows moves the search glyph with them.",
    ],
    interaction: [
      {
        trigger: "Hover or keyboard-focus the row",
        result:
          "The ⌘K chip appears, on the panel's one reveal contract. See `left-panel/b12-trailing-cluster`.",
      },
      {
        trigger: "Press ⌘K or Ctrl+K anywhere in the app",
        result:
          "The same search dialog opens. The keystroke is not handled here. This row only advertises it.",
      },
    ],
    accessibility: {
      keyboard: [
        {
          keys: "Tab",
          result: "One stop. It is a real button with a visible label.",
        },
        { keys: "Enter / Space", result: "Opens the search dialog." },
        {
          keys: "⌘K / Ctrl+K",
          result:
            "Opens the same dialog from anywhere in the app, through a window-level listener the search dialog itself owns.",
        },
      ],
      focus: [
        "The row wash and the ring that make up the focus treatment arrive entirely through the caller's class. The component ships none of its own.",
      ],
      semantics: [
        "Named by its visible text; there is no `aria-label` and none is needed.",
        "`aria-keyshortcuts` declares both chords, Meta+K and Control+K, so the shortcut is announced rather than only drawn.",
        "The ⌘K chip is hidden from assistive tech, so the key is announced once from the attribute instead of twice.",
      ],
      gaps: [
        "The button does not say what it opens. There is no `aria-haspopup` and no expanded state, so a screen reader user hears a button called Search with no signal that a dialog is about to take focus.",
        "Because the entire appearance comes from the caller, a call site that passes a bare class ships a search row with no visible focus state at all.",
      ],
    },
    implementation: [
      "It has no styling of its own. The shipped row passes the shared row and icon-box tokens from `lib/sidebar-quick-link-tokens`, which is what keeps Search aligned with the folder rows. A local class here would break that alignment silently.",
      "The click handler comes from `useWorkspaceNav()`, which THROWS outside its provider. There is no onClick prop and no optional variant, so a specimen or a test has to supply the provider.",
      'It stamps itself `data-slot="quick-link-row"`. Anything reading the rendered tree, the Figma exporter included, identifies this row by that attribute, not by its 700 characters of classes.',
      "The chip's reveal is owned by the ROW: the selectors point at `group/sidebar-action`, so a call site that does not declare that group ships a row where the chip can never appear in any state.",
      "The ⌘K keystroke is bound by the search dialog on `window`, gated so it does not fire while typing or while a blocking overlay is up. Adding a key handler here would double-fire the same command.",
      "`iconClassName` is the one structural branch: with it the glyph is centred in a transparent box, without it the glyph sits bare. Nothing third-party is imported in this file.",
    ],
  },
  "left-panel/sidebar-shortcut": {
    summary:
      "A keyboard shortcut shown beside an action.",
    usage: {
      use: [
        "The panel chip on a nav row that has a shortcut: Search's ⌘K, the global nav rows' keys.",
        "The tooltip chip inside a tooltip that already names the control, so the key rides along with the label. The collapsed rail's search and the panel toggle both do this.",
      ],
      avoid: [
        "Teaching a shortcut that has to be discoverable. The panel chip is not visible at rest, so put the key in the control's tooltip with the other chip instead.",
        "The tooltip chip on a light surface. Both its fill and its text are derived for an inverted bubble, so on white it nearly vanishes. Use the panel chip, which tints from the row's own text colour.",
        "Anything that is not a key. This is a monospace keycap, not a general tag. For a micro-label use `ui/meta-badge`.",
      ],
    },
    placement: [
      "The panel chip pushes itself to the trailing edge, so a row needs no spacer to place it.",
      "The tooltip chip sits after the tooltip's text, and the tooltip surface tightens its own right padding when a chip is present so the bubble does not read lopsided.",
    ],
    responsive: [
      "The panel chip is a fixed 20px tall and refuses to shrink, so a narrowing row truncates its label rather than squeezing the key.",
    ],
    interaction: [
      {
        trigger: "Hover or focus the row the panel chip sits on",
        result:
          "The chip appears, on the panel's one reveal contract. See `left-panel/b12-trailing-cluster`.",
      },
    ],
    accessibility: {
      semantics: [
        "The panel chip is hidden from assistive tech. The row it sits on declares the real shortcut with `aria-keyshortcuts`, so the key is announced once and the chip is decoration.",
        "The tooltip chip is NOT hidden, so its text is read as part of the tooltip's label. That is right, because a tooltip is where the key is being taught.",
        "Neither renders a `<kbd>` element. Both are spans marked with a `kbd` slot attribute, which is also the hook the tooltip surface styles them through.",
      ],
      gaps: [
        "The chip is whatever string the caller types. There is no platform switch, so a Windows visitor is shown ⌘K, and no parsing, so nothing keeps the chip and the row's `aria-keyshortcuts` attribute from disagreeing.",
        "On a touch device there is no hover and a tap does not produce focus-visible, so the panel chip is effectively unavailable. The shortcut it teaches is unreachable there anyway, but so is any label it might have carried.",
      ],
    },
    implementation: [
      "The reveal selectors live on the CHIP and point at an ancestor: `group-hover/sidebar-action` and `group-focus-visible/sidebar-action`. The row must declare that named group, as the shared quick-link row class does, or the chip has no reachable visible state.",
      "The chip is not laid out at rest, not merely transparent, so revealing it takes width from the label rather than filling a reserved seat. It pushes itself over with an auto left margin.",
      "The panel chip tints itself from the row: fill at 10% of `currentColor`, text at `currentColor`. It needs no token of its own and follows the row through hover and selected recolourings automatically.",
      "The tooltip chip's fill and text are the background colour at 15% and 80%, which only resolves correctly on the inverted tooltip surface.",
      'Both stamp `data-slot="kbd"`, and `@/components/ui/tooltip` styles descendants through that attribute, rounding them and stacking them above the tooltip\'s arrow. Renaming the slot silently unstyles every chip inside every tooltip in the app.',
      "Both are plain span wrappers that spread their props, so a caller can pass anything a span takes. Nothing third-party is imported in this file.",
    ],
  },

  // ── Tree & rows ───────────────────────────────────────────────────────
  "left-panel/global-nav": {
    summary:
      "The main destinations, pinned folders, and chats in the left panel.",
    usage: {
      use: [
        "The left panel's whole body. Adding a destination means adding one row to its flat column: Search, Home, Recent projects, pins, New chat, Chats.",
      ],
      avoid: [
        "Building a second tree. Home is the sole hierarchy; Recent projects is an atomic, flat list. Depth belongs to Home's canvas and the rail's peek card.",
        "A Sandbox row. Area-less records remain ordinary projects.",
      ],
    },
    interaction: [
      {
        trigger: "Open a chat thread or a top-level overview",
        result:
          "Both roots release, so no row is lit. Two rows lit at once would claim the destination sits in both places.",
      },
      {
        trigger: "Pin or unpin a folder",
        result:
          "The pinned region grows or shrinks inside the same column, and its hairline opens and closes with it rather than appearing.",
      },
    ],
    placement: [
      "The pins contribute rows directly into the nav's single column, so one gap setting governs the spacing between every row in the panel regardless of which component drew it.",
    ],
    accessibility: {
      semantics: [
        'The column is `<nav aria-label="Workspace">`, so a screen reader can jump to it by landmark and knows which navigation it is.',
        "Both hairlines are `aria-hidden` decoration rather than separators. The rows already name themselves, so announcing a divider would add nothing.",
      ],
    },
    implementation: [
      "Which row is lit comes from `useGlobalNav()`. Both nav layers are mounted at once, so a private copy of the selection drifts between them.",
      "One `--nav-folder-gap` governs the spacing between every row, whichever component drew it.",
    ],
  },
  "left-panel/global-nav-row": {
    summary:
      "A destination with its icon, name, and optional actions.",
    usage: {
      use: [
        "Any selectable destination in the left panel: a root, a pin, the Chats header.",
      ],
      avoid: [
        "Nesting a second control inside the row's own target. There is a layout for that case, where the styled row becomes plain and the navigating target moves underneath it.",
        "Layering a hover tint under the selected fill. The selected treatment deliberately drops the hover branch, so a selected row does not change under the pointer.",
      ],
    },
    interaction: [
      {
        trigger: "Select the row",
        result:
          "A full-bleed accent fill snaps in. Weight stays medium in every state. Selection is announced by the fill, not by getting bolder.",
      },
      {
        trigger: "Focus a control nested inside the row",
        result:
          "The row itself lights, because it watches for a focused descendant. Without that the keyboard user would focus an invisible full-row target and see nothing.",
      },
      {
        trigger: "Hover a row that has trailing controls",
        result:
          "They arrive on the panel's one reveal contract, and the row holds its label's width so nothing re-truncates. See `left-panel/b12-trailing-cluster`.",
      },
    ],
    responsive: [
      "The label is the only flexible column. The glyph box and the shortcut hint never compress, so a long name truncates rather than squeezing its neighbours.",
    ],
    accessibility: {
      semantics: [
        'A selected row emits `aria-current="page"` in both layouts, so the state is announced and not only painted.',
        "In the overlay layout the transparent full-row button carries `aria-label={label}`, because the visible text belongs to a sibling div it cannot read.",
        "`ariaKeyshortcuts` announces the same chord the visible hint prints, and `ariaHasPopup` marks the rows that open a modal instead of navigating.",
      ],
    },
    implementation: [
      "`trailingLayout` is what emits the `data-trailing-*` attributes and sizes the label's alpha mask. A row with controls and no layout never reveals them.",
      "`reserveTrailing` is what stops the label re-truncating when the controls arrive.",
      "The nested-control case is `afterLabel`'s overlay layout: the styled row becomes a div and the nav button becomes a transparent sibling underneath it.",
    ],
  },
  "left-panel/global-nav-icons": {
    summary:
      "The icons used for destinations in the left panel.",
    usage: {
      use: [
        "Picking the glyph for a left-panel destination. One drawing per destination, and the same drawing in every row state.",
      ],
      avoid: [
        "A filled variant for the selected state. These rows used to swap outline to filled and no longer do. The row's accent fill already announces selection, and a second silhouette change on top of it made the icon column flicker as the pointer moved down the nav.",
        "Treating this as the app's icon set. It is a map from a DESTINATION to a glyph, not a record of the registered icon library.",
      ],
    },
    implementation: [
      "`icon-manifest.ts` is the source of truth for the registered icon library. Do not move these there: they answer a different question.",
      "The standing outline-off / filled-on rule still governs TOGGLES. A nav row is not a toggle: it has a highlight.",
    ],
  },
  "left-panel/project-folder-menu": {
    summary:
      "Actions available for a project folder.",
    usage: {
      use: [
        "Every project-folder overflow menu, wherever the folder is drawn: the left panel, a space header, a folder chip, a pinned row. A project folder is the same object in all four, so the actions hang off one list.",
      ],
      avoid: [
        "Growing a second ellipsis beside a surface's existing menu. Host these items inside the menu that is already there.",
        "Looking for a Rename. Edit opens the project form whose first field IS the name, and the two share a gate.",
      ],
    },
    interaction: [
      {
        trigger: "Open the menu from a row",
        result:
          "The trigger stays visible for as long as the menu is up, on the panel's one reveal contract. See `left-panel/b12-trailing-cluster`.",
      },
    ],
    accessibility: {
      semantics: [
        'The trigger is labelled "More actions for {name}", so a screen reader hears which row\'s menu it is rather than a column of identical ellipses.',
      ],
    },
    implementation: [
      "Two things must never drift: the ORDER (Move, Archive, Edit) and the gate on each, which is always `can()` from `src/lib/permissions.ts`. Never compare a role inline.",
      "The trigger disappears only when the gate leaves nothing at all; `hasProjectFolderMenu()` answers that before the row renders, which is how the row knows its trailing width.",
      "Omitting a handler renders the item disabled rather than removing it. Presence of a callback is not the gate. The permission layer is.",
      "Add no reveal animation here. The shared `[data-trailing-row]` rules show and hide the trigger.",
      "The trigger's tooltip is not mounted until the first pointer-enter or focus. A large folder expands dozens of rows in one commit, and eager tooltip roots are what stall that.",
      "Host `ProjectFolderMenuItems` inside a surface's own `DropdownMenuContent` when it already owns a menu.",
    ],
    dependencies: [
      {
        name: "radix-ui: DropdownMenu",
        href: "https://www.radix-ui.com/primitives/docs/components/dropdown-menu",
        role: "the menu surface, its focus trap and its typeahead. The action list, the capability gate and the trigger's disc are this repo's.",
      },
    ],
  },
  "left-panel/b2-sidebar-menu-button": {
    summary:
      "A selectable menu row with an icon and label.",
    usage: {
      use: [
        "A plain panel row that is not part of the workspace tree: a menu list inside a panel-shaped surface.",
      ],
      avoid: [
        "Building a workspace nav row from it. The panel's own rows cancel this one's fills and paint a highlight that bleeds past the panel's gutter, which this row cannot do. Use `left-panel/global-nav-row`.",
      ],
    },
    interaction: [
      {
        trigger: "Give the row a tooltip",
        result:
          "It is anchored to the row's right and stays hidden unless the panel is collapsed. It is a rail affordance, not a general row tooltip, so in the expanded panel it will look like nothing happened.",
      },
      {
        trigger: "Mark the row active",
        result:
          "The accent fill and medium weight are pinned through hover, so an active row does not change under the pointer.",
      },
    ],
    accessibility: {
      semantics: [
        "`disabled` and `aria-disabled` paint identically, so a row disabled by attribute alone still looks disabled. Only the real `disabled` takes it out of the tab order.",
      ],
    },
    implementation: [
      "Truncation is `[&>span:last-child]:truncate` and nothing else. A label that is not the last child span will not truncate; it will push the row wide.",
      "The workspace tree neutralises this primitive with `hover:bg-transparent! active:bg-transparent!` and paints an absolute full-bleed span, because a panel highlight has to bleed past the `px-3` gutter.",
    ],
    dependencies: [
      {
        name: "radix-ui: Slot",
        href: "https://www.radix-ui.com/primitives/docs/utilities/slot",
        role: "backs `asChild`, so a link or a custom trigger can take the row's classes without an extra wrapper. Only the composition comes from Radix. The variants are this repo's.",
      },
    ],
  },
  "left-panel/b3-quick-link-row": {
    summary:
      "An icon and label for a left-panel action.",
    usage: {
      use: [
        "Any icon-plus-label action row in the panel that is not a folder: Search, Create project, Settings, Explore's Project priorities row.",
      ],
      avoid: [
        "Hand-writing the height, padding and gap at a new call site. That is what this shared shape replaced, and the alignment it holds is between two different components' rows.",
        "Taking the row without its icon box. The glyph drops back to a bare 16px and the quick-link column stops lining up with the folder column beside it.",
      ],
    },
    interaction: [
      {
        trigger: "Hover or focus the row",
        result:
          "A shortcut hint appears at the trailing edge, on the panel's one reveal contract. See `left-panel/b12-trailing-cluster`.",
      },
    ],
    implementation: [
      'The row\'s identity is `data-slot="quick-link-row"`, not its className. It is drawn 157 times across 25 components and the Figma exporter recognises it as one component through that attribute; keying on the class would tie the match to 700 characters of Tailwind.',
      "The two constants are `QUICK_LINK_ROW` and `QUICK_LINK_ICON_BOX`, from `src/lib/sidebar-quick-link-tokens.ts`. Use both: the row without the icon box drops the glyph back to a bare 16px.",
      "`--nav-hl-radius-right` and `--nav-hl-bleed` are the shared left-panel highlight contract. A nested surface such as Explore's shelf re-scopes them, so a literal radius or width opts the row out of that.",
      "`h-9 / px-3 / gap-2` are copied from `SidebarMenuButton` deliberately. If one moves, both move.",
      "The row itself declares `group/sidebar-action`, which is what the shortcut hint's reveal keys off.",
    ],
  },
  "left-panel/b12-trailing-cluster": {
    summary:
      "The drag handle and menu at the end of a row.",
    usage: {
      use: [
        "The controls that appear at a panel row's trailing edge: the reorder grip and the overflow menu.",
      ],
      avoid: [
        "Reserving horizontal space for it. It is an overlay: the label keeps its resting width and its tail dissolves instead, so no row re-truncates when the controls appear.",
        "Writing a reveal of your own on a new panel control. The contract below already covers it, and a second animation on top reads as lag.",
      ],
    },
    placement: [
      "THE PANEL'S REVEAL CONTRACT, WRITTEN DOWN ONCE. Everything that appears at a left-panel row's trailing edge answers to it: these controls, and a shortcut chip just the same. `ui/list-row` owns the terms for the whole app, and they hold here unchanged: the controls arrive on hover and on keyboard focus, they stay up for as long as a drag or an open menu lasts, and on a touch screen they are simply always there. Individual rows do not restate any of that.",
      "What is only true in the panel is that the controls FLOAT over the row rather than sitting in a slot it holds open. A 288px column has no width to reserve, so the label keeps its full measure and its tail dissolves under the cluster. That is why a panel row never re-truncates on hover the way a canvas row would have to.",
    ],
    interaction: [
      {
        trigger: "Press the grip",
        result:
          "The drag starts immediately, with no threshold to cross, and the cluster is pinned up for the duration. Any pending reorder is flushed first, inside the same pointer sequence.",
      },
    ],
    accessibility: {
      keyboard: [
        {
          keys: "Tab",
          result:
            "Reaches the overflow menu trigger, then the grip where the row's list can reorder. Focusing either reveals the whole cluster, so both are findable without a pointer.",
        },
        {
          keys: "Alt + Arrow, on the grip",
          result:
            "Moves the row one place and announces its new position. The move saves through the same owner as a drop (F-NAV-04, `trailing-action-overlay.tsx`). A grip whose list passes no `keyboard` stays `tabIndex={-1}`, so it never sits in the tab order doing nothing.",
        },
      ],
    },
    implementation: [
      'The reveal is not written here. `data-trailing-row`, `data-trailing-occlusion` and `data-trailing-layout` on the ROW drive ancestor rules in `globals.css`, so a cluster on a row without them stays at `opacity-0` forever. `data-trailing-dragging` and Radix\'s `data-state="open"` are the two holds.',
      '`--trailing-action-foreground` is set on the ROW, not on the control. `[data-trailing-selected="true"]` re-points it, so one declaration recolours every control in the cluster.',
      "`data-trailing-layout` must match the control count: `one` ramps the label mask at `calc(100% - 2.5rem)`, `two` at `calc(100% - 4rem)`, `nav-three` at `calc(100% - 5.75rem)`. A mismatch either dissolves the label too early or lets it run under the icons.",
      "`data-trailing-hold-wash` is an OPT-IN, and a panel row does not take it. It keeps the row's hover fill lit while a menu is open or a drag is in flight. That is correct on a canvas list, where the menu opens over empty space and the row being acted on would otherwise be the one row that looks untouched. In the panel the row under the open menu is usually also the SELECTED row, and a held hover wash on top of the selection fill reads as a second, brighter selection; the cluster's own hold is already enough to say which row is live. `ui/list-row` exposes it as `overlayHoldWash`, and `project-detail/detail-row` is the caller that asks for it.",
      "The grip's tooltip is not mounted until the first pointer-enter or focus. Explore's \"Home\" group expands 23 rows in one synchronous commit, and 23 eager tooltip roots is what stalls that disclosure.",
    ],
    dependencies: [
      {
        name: "motion: drag controls",
        href: "https://motion.dev/docs/react-gestures#drag",
        role: "lets the grip start a drag that belongs to the row's reorderable item, which is a Motion `Reorder.Item`. That is the whole of the library involved: no dnd-kit, no react-beautiful-dnd. The grip itself, its reveal and the persisted order are hand-rolled in `src/components/workspace/sidebar-nav-primitives.tsx` and `src/lib/pinned-folders.ts`.",
      },
    ],
  },
  "left-panel/sidebar-session-meta": {
    summary:
      "A chat’s title, agent status, and unread indicator.",
    usage: {
      use: [
        "Any surface that draws a chat-session row. The expanded panel and the collapsed rail's peek card both render these, which is what keeps the two identical.",
        "When you need the app's session status vocabulary rather than inventing a fourth state for it.",
      ],
      avoid: [
        "A clipped label anywhere outside a session row. Use `ui/truncated-title` directly. This wrapper exists only to pin the session register.",
        "The timestamp itself. The status mark never draws one; the row stamps its own.",
        "A progress indicator you can quantify. The spinner says work is happening and nothing more; for measured progress this is the wrong component.",
      ],
    },
    responsive: [
      "The title takes the row's remaining width and truncates; the status mark never shrinks, so the name gives way first.",
      "A session that is finished with nothing new renders no mark at all, so there is no reserved trailing seat. The title runs to the row's edge on those rows and stops short on the others.",
    ],
    interaction: [
      {
        trigger: "Open a session that had failed",
        result:
          "Its red dot goes away. The failure is a property of the turn you now have in front of you, so having opened the row is enough to retire the mark.",
      },
      {
        trigger: "Open a session that had answered while you were elsewhere",
        result:
          "Its indigo dot goes away, but not because you opened it before: opening the chat is what sets the session back to done. This is the difference that matters: a chat you opened last week and have not touched since can still raise a fresh dot the moment its reply lands.",
      },
      {
        trigger: "A reply finishes in a chat you are not looking at",
        result:
          "That row raises the indigo dot and nothing else moves. The panel does not switch you to it and does not take your place in the chat you are reading; the dot waits until you are ready.",
      },
      {
        trigger: "Open a session that is still running",
        result:
          "The spinner stays. Running is resolved first, so an agent still working is never silenced by the fact that you looked.",
      },
      {
        trigger: "Send in one chat, then in another",
        result:
          "Two rows spin at once. Up to three chats answer in parallel, so several of these marks can be turning down the panel at the same time, each one belonging to its own thread.",
      },
    ],
    accessibility: {
      focus: [
        "Neither export takes focus. Both are spans; the row around them owns the tab stop and the focus ring.",
      ],
      semantics: [
        "Every mark carries a visually hidden word (Processing, Error, Unread) plus the same word as a native tooltip, so the state is never colour-only.",
        "The empty result is correct rather than missing: a session that is finished with nothing new is announced as its title alone.",
      ],
      gaps: [
        "Nothing announces a change. When a run finishes and the spinner becomes a dot, there is no live region, so the new state is only discovered on the next read of the row. That gap widened when chats began answering in parallel: the dot is now the whole notification for a reply that arrived in a chat nobody was watching, and a screen-reader user is told about it only when they walk back over the panel.",
        "The title's tooltip cannot be reached by keyboard. See `ui/truncated-title`.",
        "Error and unread differ only by colour once you can see them; the hidden word is the only thing that distinguishes them, so a colour-blind sighted reader gets no distinction at all.",
      ],
    },
    implementation: [
      "`relativeTime` is exported from this same module and is what a caller should use to stamp a row. `updatedAt` is discarded by the status mark, so a timestamp has to be rendered by the caller. It short-circuits `0` to an empty string, which is what keeps `Date.now()` out of the design-system captures.",
      "The lookback ladder is NOT owned here: `formatLookback` in `lib/content` owns it, and every row call site comes through `relativeTime` so the abbreviated, suffix-less style is decided once. This file used to disagree with the artifact surfaces about how long a month is.",
      "Do not reorder the branches, and do not fold `!read` back over both dots. `running` is tested first, and `read` is consulted on the ERROR arm alone. `readIds` is area-scoped and only ever meant “this row has been opened”, so it cannot speak to a reply that arrived after that open; gating the unread dot on it left every chat you had ever visited unable to tell you it had answered.",
      "The status colours are mixed 45% into `currentColor`, so a mark tints with the row it sits in, whether selected, hovered or muted, instead of punching a saturated dot into a quiet row.",
      "`SessionTitle` pins its register before merging the caller's class. That order is the whole reason chat rows and folder rows cannot drift apart, and it inverts if someone moves the merge.",
      "Nothing third-party is imported here; the spinner is a CSS animation on the icon and there is no motion library in this file.",
    ],
  },

  "left-panel/rail-peek-card": {
    summary:
      "A preview of a destination beside the collapsed panel.",
    usage: {
      use: [
        "Showing what is inside a rail cell's destination. It is the rail's answer to the expanded panel's disclosures, and the reason collapsing the panel does not cost the reader the ability to see where anything is.",
      ],
      avoid: [
        "Diverging from the expanded panel's row anatomy. The card exists to make collapsing free, which it only is if nothing reads differently.",
        "Bouncy motion. This is a disclosure, not an entrance: a short fade plus a small slide, mirrored on exit.",
        "A forced-open state for a screenshot. Hover and focus are the whole interface, and anything else would be a second way in that the rail never uses.",
      ],
    },
    interaction: [
      {
        trigger: "Move the pointer from the cell toward the card",
        result:
          "It stays open. A transparent gutter bridges the gap so the pointer never leaves the hover subtree.",
      },
      {
        trigger: "Open a destination with nothing in it",
        result:
          'The empty label shows at the card\'s own edge in the muted voice. The card also answers "is there anything here?", so it opens either way.',
      },
      {
        trigger: "Reduced motion",
        result:
          "The card appears with no slide and fades out with no travel. It is resolved once by the host and passed down, not read inside the card.",
      },
    ],
    placement: [
      "It opens flush with the cell's top edge, immediately to its right, above the rail. The caller does not position anything, because the card wraps the trigger.",
      "One left edge inside the card. The header row takes no leading mark, so nothing is indented to clear one.",
    ],
    accessibility: {
      focus: [
        "Tabbing from the cell into the card does not dismiss it: the close ignores a focus move whose destination is still inside the wrapper. Blur alone would close the card the moment the keyboard reached it.",
      ],
      semantics: [
        'The card is `role="menu"` named after the destination, its rows are `role="menuitem"`, and the current row carries `aria-current`.',
        "The header row is a real target, not a label, so the destination itself is always reachable from its own card.",
      ],
      gaps: [
        "It behaves as a menu in name only: there is no arrow-key roving between rows and no Escape handler, so a keyboard user Tabs through the rows and closes it by Tabbing out.",
        "The empty label is a plain div, so a destination with nothing in it announces its name and then a bare sentence with no list around it.",
      ],
    },
    implementation: [
      "The header row takes no glyph. The card hangs off the rail cell that draws this destination's mark and is read with that cell in view, so a header glyph is the same drawing twice in one glance. That column was the only reason glyph-less rows were ever indented, so with it gone the header, the rows and the empty label all sit at the card's `px-2` edge.",
      "The motion is a 0.14s fade plus a 4px x-slide on `motionEase.reveal`, mirrored on exit.",
    ],
    dependencies: [
      {
        name: "motion: AnimatePresence",
        href: "https://motion.dev/docs/react-animate-presence",
        role: "keeps the card mounted long enough to fade out. The open state, the hover bridge and the row anatomy are this repo's.",
      },
    ],
  },
  "left-panel/b14-project-peek-card": {
    summary:
      "Marks a folder pinned to the left panel.",
    usage: {
      use: [
        "Anywhere a pinnable thing has to report whether it is currently pinned: the panel's pinned rows, the flat nav, a space header, a space's folder chips. One mark in all of them, so the reader learns it once.",
        "Inside a row's menu, where the hollow form stands for the Pin verb. In place, on a row or a chip, the mark only ever appears filled, because it is only drawn on something that IS pinned.",
      ],
      avoid: [
        "Documenting the control that flips the state here. That is a button and behaves like one: see `ui/button`.",
        "A crossed-out mark for the unpinned form. One silhouette, fill as the only difference, which is the house rule for every toggle mark in the app.",
        "The retired project peek card. The collapsed rail builds every flyout from `left-panel/rail-peek-card` now.",
      ],
    },
    implementation: [
      "`PinGlyph` takes one prop, `pinned`, and it sets `fillOpacity` to 1 or 0. Size and colour come from the call site's `className`.",
      "`ProjectPeekCard` is still exported from the peek-card module and nothing mounts it.",
    ],
  },

  // ── Overlays & transitions ────────────────────────────────────────────
  "left-panel/a5-overlay-states": {
    summary:
      "Search, menus, and previews shown over the left panel.",
    usage: {
      use: [
        "Working out which owner an overlay in the panel belongs to. There are three, and they answer to three different components: the search flyout, a row's context menu, and the rail's peek card.",
      ],
      avoid: [
        "Adding a fourth overlay owned by the panel itself. Search already opens at the document root and a menu already belongs to its row; a new one almost certainly belongs to whichever of those two it resembles.",
      ],
    },
    interaction: [
      {
        trigger: "Open a row's context menu",
        result:
          "The row's trailing controls stay up until it closes, on the panel's one reveal contract. See `left-panel/b12-trailing-cluster`.",
      },
      {
        trigger: "Hover a rail cell that stands for a folder",
        result:
          "A peek card opens to its right. That is pointer and focus state inside the card, not panel state. See `left-panel/rail-peek-card`.",
      },
    ],
    placement: [
      "The search flyout portals to the document root, so it is never clipped by the panel's scroller and never inherits the panel's stacking context.",
    ],
    implementation: [
      "None of the three takes a controlled `open` prop from AppSidebar, which is why all three specimens are marked unreachable rather than photographed.",
      'Radix sets `data-state="open"` on a menu trigger, and that attribute alone is what pins the row\'s trailing cluster visible after the pointer has left.',
    ],
  },
  "left-panel/nav-swap-static": {
    summary:
      "Shows the selected page immediately after navigation.",
    usage: {
      use: [
        "Wrapping a destination that a left-panel click opens. The house rule as a provider: a left-panel page switch is a REFRESH, not a transition, with no crossfade, no shared-element travel, no mount reveal, no stagger.",
      ],
      avoid: [
        "Routing a card-to-reader zoom through it. The card IS the reader's origin, so that morph stays.",
        "Shortening the settle deadline to a frame count. The deadline only bounds an idle page, so content arriving on its own much later, a streamed answer for instance, still gets its entrance.",
      ],
    },
    interaction: [
      {
        trigger: "Click a left-panel row",
        result:
          "The static window opens and the destination paints complete and settled on frame 1. The rows sit side by side at the same level, so there is no spatial relationship between the pages they open.",
      },
      {
        trigger: "The reader's next input, or the deadline",
        result:
          "The window closes on its own. Every suppressible destination is code-split and mounts hundreds of milliseconds after the click, so a two-frame window would have closed long before it.",
      },
    ],
    implementation: [
      "Use the FROZEN reader for a one-shot entrance. Reading the live value there is a bug: flipping an element back to an animated one a frame after mount remounts the subtree and replays the entrance the provider exists to suppress.",
      "`SETTLE_DEADLINE_MS` bounds an idle page only. It renders nothing visible; any `nonce` change opens the window, and the provider closes it itself.",
    ],
  },
}
