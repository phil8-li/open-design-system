// Guidance for the `ui` group — UI primitives, 33 components.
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

import type { DsComponentGuidance } from "../ds-guidance"

export const DS_GUIDANCE_UI: Record<string, DsComponentGuidance> = {
  // ── Controls ──────────────────────────────────────────────────────────
  "ui/button": {
    summary:
      "An action button, with text or an icon.",
    usage: {
      use: [
        "Any action the reader takes with a single press: submit, cancel, open a menu, run an agent.",
        "Icon-only controls, through one of the five square sizes, so the glyph steps down with the box instead of being resized by hand.",
        "A destructive action, which has a look of its own and carries that colour into its focus halo.",
        "A link that has to weigh the same as the controls beside it, so an action row reads as one set rather than as buttons plus text.",
        "The trigger for a menu. Three of the six looks hold their hover fill for as long as the menu they opened is up.",
      ],
      avoid: [
        "A destination rather than an action. A row that navigates is a row: in the left panel `left-panel/b2-sidebar-menu-button`, on the canvas `ui/list-row`.",
        "A state the control should keep holding once pressed. Panel toggles in this app change their glyph instead of keeping a fill; see `left-panel/left-panel-toggle`.",
        "Moving between peer views of the same thing. That is `ui/tab-strip`, which owns the selected indicator.",
        "Five actions in a row on one object. Put them behind `ui/dropdown-menu`, which costs no space until it is asked for.",
      ],
    },
    interaction: [
      {
        trigger: "Hover",
        result:
          "Every look has its own step: the solid one lightens, outline and ghost take a quiet wash, secondary moves one rung down the grey ladder, destructive deepens its red tint, and the link look underlines. Nothing moves, so the row does not reflow.",
      },
      {
        trigger: "Press",
        result:
          "The button scales down 2% for the duration of the press. A menu trigger is excluded, because the menu opening is already the feedback.",
      },
      {
        trigger: "Open a menu from an outline, secondary or ghost button",
        result:
          "The trigger takes and holds its hover fill for as long as the menu is open, so it reads as the source of what appeared. The other three looks have no such branch.",
      },
      {
        trigger: "Focus by keyboard",
        result:
          "A solid border plus a 3px halo. Destructive is the one look that recolours that halo to match itself. A pointer press draws neither.",
      },
      {
        trigger: "Disable",
        result:
          "The whole button drops to half opacity and stops receiving the pointer at all, so hover, press and any tooltip attached to it are dead together. It also leaves the tab order.",
      },
      {
        trigger: "Mark it invalid",
        result:
          "It takes the same red border and halo the text fields wear, so a control that failed a check matches the field that failed with it.",
      },
      {
        trigger: "Start work behind it",
        result:
          "Nothing. There is no busy or loading state, so a button that has kicked off an agent looks exactly like one that has not, and any spinner or disabled window is the surface's own.",
      },
      {
        trigger: "Touch",
        result:
          "No coarse-pointer branch at all. Every size keeps its declared height, so the two smallest ones stay 24px tall targets on a phone.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Focuses the button and draws the ring. Disabled buttons drop out of the tab order." },
        { keys: "Space / Enter", result: "Activates it. This is a real button element unless the styling has been handed to another tag." },
      ],
      focus: [
        "The ring is `focus-visible` only, so a mouse press draws nothing.",
        "The ring keeps a 30% halo alongside the solid border. The border alone already clears 3:1; the halo is what makes the focused control findable on a busy row.",
      ],
      semantics: [
        "An icon-only size renders no text and nothing here supplies a name, so pass `aria-label` or a screen reader announces an unlabelled button.",
        "`asChild` puts the styling onto the child element, which then has to be something genuinely pressable. A styled div is not.",
      ],
      gaps: [
        "`disabled` removes pointer events along with the click, so a tooltip on a disabled button never opens. Where the reason for the disabled state matters, put the explanation on a wrapper.",
        "There is no busy or loading state. A button that has started work looks exactly like one that has not, so the call site owns that.",
        "The two smallest sizes are a 24px box with no coarse-pointer enlargement, well under a comfortable touch target. On a surface that has to work on a phone, step up the size rather than expecting the component to.",
      ],
    },
    implementation: [
      "Do not override the height with a class. The size ladder is what lines a button up with the 36px control box the fields and controls beside it share.",
      "`asChild` hands the props and the class string to the child element through a Radix slot; it is how a link gets button styling without an anchor being nested inside a button.",
      "Each look already declares its own hover step. Adding a hover fill to `link` or `default` at a call site paints a second one on top.",
      "Two independent axes, six looks by ten sizes, declared once with cva and echoed onto the element as `data-variant` and `data-size`. Do not build the intersections as separate Figma components.",
      "The ladder is five heights, each with a square twin: `xs` and `icon-xs` at 24px, `sm` and `icon-sm` at 32px, `default` and `icon` at 36px, `lg` and `icon-lg` at 40px, `xl` and `icon-xl` at 44px. A twin is the same height with equal sides, so an icon-only control keeps its row's rhythm. The top rung is the coarse-pointer box, so a deliberately large action does not need a separate touch-target override.",
      "Any svg child is auto-sized to 16px, or 12px in the two `xs` sizes. Tag a leading or trailing glyph with `data-icon` so the padding on that side tightens; that is what keeps the optical box even.",
      "The secondary look's rest and hover are both real rungs of the app's grey ladder, not a fill with a colour mix on top. The mix tracked the theme but landed on no rung and drifted from the plates and tab pills wearing the same grey.",
      "`active:` and `disabled:` live in the shared base string and are identical in every look. Only the `aria-expanded:` branch and the destructive focus ring differ by look.",
    ],
    dependencies: [
      {
        name: "radix-ui: Slot",
        href: "https://www.radix-ui.com/primitives/docs/utilities/slot",
        role: "hands the props and the class string to a child element when `asChild` is set. Only that hand-off comes from Radix. The looks, the sizes and every state branch are this repo's.",
      },
      {
        name: "class-variance-authority: cva",
        href: "https://cva.style/docs",
        role: "assembles the class string from the two axes and their defaults. It holds no design decision, only the shape of the declaration.",
      },
    ],
  },
  "ui/input": {
    summary:
      "A field for one line of text.",
    usage: {
      use: [
        "One line of text the reader types or edits: a name, a search term, a URL.",
        "Inside a modal field, where it sits on the popover fill rather than the canvas.",
        "A field that has to line up with the buttons beside it, since it stands exactly as tall as the default button.",
        "Picking a file, which the browser draws as a small flat button inside the field rather than the grey slab it uses by default.",
      ],
      avoid: [
        "More than a line of prose. That is `ui/textarea`, which is taller and squarer.",
        "A value chosen from a fixed set. A select or a set of chips says what the options are, and an input does not.",
        "Search over a list you are already showing, where a filter row reads better than a bare box; the modal search field in `modals/create-modal` is the pattern.",
      ],
    },
    interaction: [
      {
        trigger: "Rest",
        result:
          "A soft translucent fill with no border of its own, so a stack of fields reads as a stack of shapes rather than a grid of boxes. Placeholder text is muted, one step quieter than what the reader types.",
      },
      {
        trigger: "Hover",
        result:
          "Nothing. The fill does not lift and no border appears; a text field is not something you can press wrongly, so it does not advertise.",
      },
      {
        trigger: "Focus by keyboard",
        result:
          "The transparent border takes the focus colour. There is no halo, unlike a button, and clicking in draws nothing at all because the caret has already said where you are.",
      },
      {
        trigger: "Fail validation",
        result:
          "The border turns red and a 3px halo appears behind it. Focusing afterwards keeps the halo up and returns the border to the focus colour, so the field says both things at once instead of one overwriting the other.",
      },
      {
        trigger: "Disable",
        result:
          "Half opacity, no pointer events, out of the tab order. There is nothing to click into and nothing to type.",
      },
      {
        trigger: "Start work behind it",
        result:
          "Nothing. There is no busy state and no spinner slot, so a field waiting on a check looks like one that is not.",
      },
      {
        trigger: "Focus it on iOS",
        result:
          "No page zoom, because the type is 16px on narrow screens. Overriding that down to 14px on a phone makes Safari zoom the page in and never zoom back out.",
      },
    ],
    responsive: [
      "`w-full min-w-0`. The input takes its width from the parent and will shrink below its own content rather than force a flex row wider. Set the width on the field around it, not here.",
      "Type is 16px below `md` and 14px from `md` up. The large value is not a style choice: iOS Safari zooms the page when a focused input is under 16px, and the zoom does not come back on blur.",
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Focuses the field and colours its border." },
        { keys: "Any key", result: "Types. There is no interception. This is a plain `<input>`, so the browser's own editing, selection and IME behaviour is intact." },
      ],
      focus: [
        "The focus treatment is a border colour change and nothing else, `focus-visible` only. Clicking in draws nothing, because the caret already says where you are; arriving by keyboard colours the border, because nothing else would.",
        "That border alone is the whole signal, so the field must not be placed on a fill close to the focus colour, and a call site must not paint a resting border that competes with it.",
        "A focused invalid field says both things at once: the destructive halo stays up while the border takes the focus colour.",
        "Disabled fields drop out of the tab order and lose pointer events, so a disabled input cannot be focused into and silently ignored.",
      ],
      semantics: [
        "No label is built in, by design. The field around it owns that. An input with neither a paired label nor an `aria-label` is unusable by screen reader, and nothing in this component will warn you.",
        "Set `aria-invalid` rather than a red class. The colour is a consequence of the state, and only the attribute is announced.",
      ],
      gaps: [
        "There is no built-in error message slot, so nothing associates the failure text with the field. Add `aria-describedby` at the call site or the reason for the red border is visible only to people who can see it.",
        "There is no required marker, no character counter and no busy state. Every one of those is the field wrapper's job.",
        "The disabled style asks for a blocked cursor and then removes pointer events, so that cursor never actually appears. Harmless, and worth knowing before someone tries to fix it.",
      ],
    },
    implementation: [
      "`aria-invalid:focus-visible:border-ring` is not redundant. Tailwind emits the invalid rule last, so without restating the focused colour under both variants an invalid field swallows its own focus border. The same pair appears in `ui/textarea`.",
      "The invalid treatment has a dark-mode retone here that the textarea does not have: a softer border and a stronger halo, so red on a dark fill does not glare.",
      "The height is the shared 36px control box, so do not override it with a class or the field stops lining up with the buttons in its row.",
      "`type=\"file\"` is styled here rather than left to the browser: the picker renders as a flat borderless button inside the field. Nothing else about a file input is handled, so the chosen filename display is still the browser's.",
    ],
  },
  "ui/textarea": {
    summary:
      "A field for longer text.",
    usage: {
      use: [
        "More than a line of prose the reader types: a description, a summary, a set of steps.",
        "Anywhere the field should hold a fixed size on the page while the reader writes into it, so the surrounding layout never jumps as they type.",
        "Editing text the reader will read back as much as write, since the line spacing here is set for reading rather than for cramming lines in.",
      ],
      avoid: [
        "A single line such as a name, a search term or a URL. That is `ui/input`, which is shorter and rounder.",
        "A field that should grow with its content. Nothing here grows, so that behaviour belongs to the call site.",
        "A message to an agent. The chat composer in `chat/chat-composer` owns that, with its own send key, attachments and dictation.",
      ],
    },
    responsive: [
      "Full width of its parent, with a floor of 5rem that call sites raise rather than replace: 7rem in the summary editor, 20rem in the memory tab.",
      "Overflowing text scrolls inside that box. The floor is a minimum height, never a maximum.",
    ],
    interaction: [
      {
        trigger: "Rest",
        result:
          "A soft translucent fill with no border of its own and no corner grabber, so the box the reader sees at rest is the box it will still be when they are done.",
      },
      {
        trigger: "Hover",
        result:
          "Nothing. There is no fill change and no border, matching the single-line field.",
      },
      {
        trigger: "Focus by keyboard",
        result:
          "The transparent border takes the focus colour. There is no halo, which matches the single-line field rather than the button. Clicking in draws nothing, because the caret has said it.",
      },
      {
        trigger: "Type past the bottom",
        result:
          "The text scrolls inside the fixed box. The field never grows, so the page under it never moves while the reader is writing.",
      },
      {
        trigger: "Drag the bottom-right corner",
        result:
          "Nothing happens. The native resize grabber is removed outright, so there is no affordance to design around and none to draw in Figma.",
      },
      {
        trigger: "Fail validation",
        result:
          "The border turns red and a 3px halo appears. Focusing afterwards keeps the halo up and returns the border to the focus colour, so the field says both things at once instead of one overwriting the other.",
      },
      {
        trigger: "Disable",
        result:
          "Half opacity, no pointer events, out of the tab order.",
      },
      {
        trigger: "Touch",
        result:
          "No coarse-pointer branch. The type here is 14px at every width, unlike the single-line field, so a phone surface that focuses this box can be zoomed in by iOS Safari.",
      },
    ],
    accessibility: {
      keyboard: [
        {
          keys: "Tab",
          result:
            "Focuses the field. Pressing it again moves to the next control rather than inserting a tab character; that is the browser's own behaviour and nothing here intercepts it.",
        },
        { keys: "Enter", result: "Inserts a line break. Nothing here submits a form." },
      ],
      focus: [
        "The focus border is `focus-visible` only, so clicking in draws nothing extra and the caret does the work.",
        "Disabled fields lose pointer events and drop to half opacity, so a disabled field cannot be focused into and silently ignored.",
      ],
      semantics: [
        "No label is built in. The field around it owns that, through a `<label htmlFor>` or an `aria-label`; the memory tab uses the second.",
        "Set `aria-invalid` rather than a red class. The colour is a consequence of the state and only the attribute is announced.",
      ],
      gaps: [
        "There is no error message slot, so nothing ties the failure text to the field. Add `aria-describedby` at the call site or the red border is information only a sighted reader gets.",
        "The invalid treatment has no dark-mode retone, unlike the input's. In dark mode the red border and halo stay at their light values.",
        "There is no character counter and no remaining-length announcement, so a call site that caps the length has to say so itself.",
        "Type is 14px at every width. On a phone, focusing this field can make iOS Safari zoom the page in, which the single-line field avoids by holding 16px on narrow screens.",
      ],
    },
    implementation: [
      "`resize-none` removes the native corner grabber outright, so there is no resize affordance to design around and none to draw in Figma.",
      "`aria-invalid:focus-visible:border-ring` is not redundant. Tailwind emits the invalid rule last, so without restating the focused colour under both variants an invalid field swallows its own focus border. See the same note in `ui/input`.",
      "Raise the floor with `min-h-*` at the call site when a field expects paragraphs, rather than changing the shared minimum here.",
    ],
  },
  "ui/tab-strip": {
    summary: "Switch between related views or open files.",
    usage: {
      use: [
        "Related views in the same region, such as Team and Key context in the right panel.",
        "Files opened beside those views. Use the browser indicator for the current right-panel header.",
      ],
      avoid: [
        "Steps that must happen in order. Use the lifecycle stage cards on the project overview.",
        "A single on or off choice. Use a toggle.",
      ],
    },
    placement: [
      "Browser tabs sit inside the right panel's header and join its content plane.",
      "Underline tabs sit on a container rule. Pill tabs fit within a control row.",
    ],
    interaction: [
      { trigger: "Select a tab", result: "The caller switches the view. Underline and pill indicators move to the selection; browser tabs join the selected view to its header." },
      { trigger: "Close a browser tab", result: "The strip selects the next available tab, then the previous one if no next tab remains. The caller removes the item." },
      { trigger: "Open a browser tab menu", result: "Pin, close, reorder, and select tabs. Rename needs a rename handler; reopening needs a reopen handler." },
      { trigger: "Drag a browser tab", result: "The displayed order changes. Pinned tabs stay in their own group." },
    ],
    responsive: [
      "Browser tabs share the available width and scroll when the seats no longer fit. Pinned tabs use a compact seat.",
      "Underline and pill strips need a scrolling parent when their labels exceed the available width.",
      "Use `maxLabelCh` for user-supplied file names in underline and pill tabs. Browser tabs fit their labels to their seats.",
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Browser tabs use the selected tab as the entry point. Underline and pill tabs each remain a tab stop." },
        { keys: "Left / Right, Home / End", result: "Move and select within browser tabs." },
        { keys: "Delete", result: "Closes a focused browser tab when it has a close handler." },
        { keys: "Shift F10", result: "Opens the browser tab actions menu." },
        { keys: "Alt Shift Left / Right", result: "Reorders a browser tab within its pinned or unpinned group." },
        { keys: "Alt Shift T", result: "Reopens the last closed browser tab when a reopen handler exists." },
        { keys: "Space / Enter", result: "Selects the focused tab." },
      ],
      focus: [
        "Browser tabs retain focus through selection, closing, and menu actions. Closing the final tab moves focus to the empty strip.",
        "The close control has a specific accessible name. In underline and pill tabs, `closeVisibility` controls whether it is always shown or revealed on hover and focus.",
      ],
      semantics: [
        "The strip uses `tablist`; each view uses `tab` and announces `aria-selected`. Supply an `ariaLabel` for the group.",
        "A close control is a sibling button, so it does not nest a button inside a tab button.",
      ],
      gaps: [
        "Underline and pill tabs do not implement arrow-key navigation.",
        "The strip does not wire `aria-controls` or panel roles. The caller must connect each tab to its content.",
      ],
    },
    implementation: [
      "The public API selects by index. Browser tabs track displayed order by item identity; provide a stable `id` when labels can change.",
      "`indicator=browser` delegates to BrowserTabStrip. Its sizing, keyboard handling, menus, and ordering belong to that owner.",
      "`layoutIdScope` namespaces the shared indicator for underline and pill tabs.",
    ],
    dependencies: [
      { name: "motion/react", href: "https://motion.dev/", role: "Shared indicators for underline and pill tabs, plus drag and layout motion for browser tabs." },
      { name: "radix-ui", href: "https://www.radix-ui.com/primitives/docs/components/dropdown-menu", role: "Keyboard and focus handling for the browser tab actions menu." },
    ],
  },

  // ── Containers ────────────────────────────────────────────────────────
  "ui/cell": {
    summary:
      "A row with a label and optional details on either side.",
    usage: {
      use: [
        "Any row in a list, once its height is one of the five the app has settled on: 44, 50, 52, 56 or 68.",
        "Wrapping the text stack in the text region even when it is the only region, since that is what tells a trailing role apart from a suffix on the label.",
        "Marking up a row you are about to hand to a designer, so the leading, text and trailing parts of every list in the app are named the same way and can be compared side by side.",
      ],
      avoid: [
        "Reaching for it to get a look. It has none, and every fill, radius, padding and type stays with the surface. The painted rows are `ui/list-row` on the canvas and `left-panel/b2-sidebar-menu-button` in the panel.",
        "A row whose height is not one of the five. An off-ladder row is meant to be rejected loudly rather than snapped onto its nearest neighbour.",
        "A row in a table with real columns, where the widths are shared down the whole column rather than owned by the row. That is `project-details/portfolio-row`.",
      ],
    },
    placement: [
      "The three regions read leading, text, trailing. Their order and their layout are the surface's own; this component only marks them.",
      "A trailing CONTROL is a sibling of the trailing region, not an occupant of it. The region's padding belongs to the text, and a button brings its own.",
      "A leading child that is a menu or tooltip trigger cannot be wrapped in the leading region, because the trigger renders its own child and the region marking never reaches the page.",
    ],
    interaction: [
      {
        trigger: "Hover, press, focus or drag",
        result:
          "Nothing, at every one of them. This component declares no state treatment at all, so the wash, the revealed actions and the focus ring in any row you have seen come from the surface that used it.",
      },
      {
        trigger: "Mark it selected",
        result:
          "Still nothing visible. The selected flag reaches the page as a marker the surface can style against, so two lists can agree on the word and disagree on the look.",
      },
    ],
    accessibility: {
      semantics: [
        "Nothing here declares a role. The row renders whatever tag the surface passed, so a list item stays a list item and a pressable row stays a button, and the accessible name is still the surface's job.",
      ],
      gaps: [
        "`selected` reaches the page as a data attribute only. It is not `aria-selected` and not `aria-current`, so a row marked selected here announces nothing until the surface adds one of those itself.",
      ],
    },
    implementation: [
      "The props are `cellType` and `cellSize`, not `type` and `size`. Most rows are buttons, where `type` is the submit-behaviour attribute, and a prop named `type` would have quietly turned every row inside a form into a submit button.",
      "`cellSize` is the row height in px and it is DECLARED, never measured. Two families can share a height and agree on nothing else, so the rendered box cannot say which family a row belongs to.",
      "The type list holds two of the design library's nine, because the other seven have no render site behind them. A wider list would send rows to the export's reject bucket instead of matching a master.",
      "`CellLeading`, `CellText` and `CellTrailing` each take an `as` prop and default to a `<span>`. Pass the tag the surface already rendered: a text stack laid out as a block needs `as=\"div\"` or `as=\"p\"`, because a span will not lay out the same way. The region marks the tree, it does not choose the element.",
      "Do not add a class here. A skin at this level would reach every surface that has adopted the row at once, and it is the one change that cannot be pixel-neutral. When two surfaces converge on one skin, that skin moves onto a size step in `author-atoms.js` and both bind to it.",
    ],
  },
  "ui/collapsible": {
    summary:
      "Show or hide a section of content.",
    usage: {
      use: [
        "A show-and-hide of a single region, driven by a single trigger, where the surface will supply the whole treatment.",
        "Content worth offering but not worth reading first: an agent's reasoning trace, a long provenance list.",
        "A fold whose look has to match the surface around it exactly, since nothing is inherited from here to argue with.",
      ],
      avoid: [
        "A set of sections where opening one should close the others. This holds one region; for that behaviour the left panel's section folding in `left-panel/global-nav` is the worked example.",
        "Anything that needs a ready-made chevron, hover or height animation. Nothing here paints, so the call site writes all three. The chevron itself is `ui/animated-chevron`.",
        "Content that should come in over the page rather than push it down. That is `ui/dropdown-menu` for a list of actions and `ui/sheet` for a panel.",
      ],
    },
    interaction: [
      {
        trigger: "Hover or focus the trigger",
        result:
          "Nothing. The component adds no wash and no ring, so a bare trigger is invisible until it is pressed.",
      },
      {
        trigger: "Activate the trigger",
        result:
          "The region is added to the page, or taken off it. By default the closed content is not hidden, it is not rendered at all, so treat closed as an absent subtree when measuring.",
      },
      {
        trigger: "Ask the content to stay mounted",
        result:
          "The region stays in the tree in both states, which is how the chat disclosure animates its own height. The call site then owns hiding it from screen readers too, or the closed text is still read aloud.",
      },
      {
        trigger: "Open or close",
        result:
          "No transition of any kind. The height snaps, and every smooth fold you have seen in this app is animated by the surface, not by this.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Reaches the trigger, then the region's own focusable children once it is open." },
        { keys: "Space / Enter", result: "Toggles the region while the trigger has focus." },
      ],
      semantics: [
        "Radix puts `aria-expanded` and `aria-controls` on the trigger, so the state and the target it governs are both announced without the call site adding anything.",
      ],
      gaps: [
        "`disabled` reaches the trigger as `data-disabled` and paints nothing at all, so a disabled trigger looks exactly like a live one until it is pressed. The treatment is the call site's to add.",
      ],
    },
    implementation: [
      "The wrapper adds `data-slot` attributes and nothing else: no class, no height animation, no chevron. That is the contract, not an omission.",
      "Radix publishes `--radix-collapsible-content-height` on the content and this wrapper never reads it, so every expand and collapse animation in the app belongs to the call site's own stylesheet.",
    ],
    dependencies: [
      {
        name: "radix-ui: Collapsible",
        href: "https://www.radix-ui.com/primitives/docs/components/collapsible",
        role: "does all of the work: the open state, the trigger's ARIA wiring, and the mount and unmount of the content. This repo adds only the slot attributes.",
      },
    ],
  },
  "ui/separator": {
    summary:
      "A line separating related groups.",
    usage: {
      use: [
        "Dividing groups that are already related: menu sections, a popover's footer from its body.",
        "Where the gap alone has stopped reading as a division.",
        "Down the middle of a split row, as a vertical rule that takes its height from the row rather than from a fixed number.",
        "As the heavier band that marks a real break between sections, when a hairline would read as one more row edge.",
      ],
      avoid: [
        "Between every row in a list. If each row needs a rule the rows are too tight; add air, or give the group a heading with `ui/section-heading`.",
        "Separating two things that are not already related. A rule groups as much as it divides, so unrelated blocks want space or a section of their own.",
        "Underlining a filled shape such as the small plate a row's leading mark sits on. The fill is already the edge, and a hairline beside it reads as a double line.",
      ],
    },
    interaction: [
      {
        trigger: "Hover, press, focus or touch",
        result:
          "Nothing at any of them. This is a static rule with no states, it is never in the tab order, and it does not respond to the pointer.",
      },
    ],
    placement: [
      "A hairline runs the full width of its container by default. `inset` pulls it in by 16px so it starts under the text rather than under the padding. That is the menu-section look.",
      "The thick weight is a full-bleed band and takes no inset. It reserves 8px of clearance above itself, so a section break reads as air plus a bar rather than as a heavy line.",
    ],
    responsive: [
      "Horizontal is `w-full`, vertical is `w-px self-stretch`. Both take their length from the parent, so neither needs a breakpoint of its own.",
      "The orientation branch resolves in JS rather than through `data-orientation` variants, which means a call site can override the width. A surface that must bleed past its parent's padding can pass `-mx-1.5 w-auto` and have it win.",
    ],
    accessibility: {
      semantics: [
        "Decorative by default, which renders `role=\"none\"`. A rule that only groups things visually should not be announced, because the grouping is already in the reading order.",
        "Pass `decorative={false}` when the rule carries meaning a listener would otherwise miss, and it becomes `role=\"separator\"`.",
      ],
    },
    implementation: [
      "The Divider design component and Separator code component share the same weight and inset axes. The code owner defines which combinations are supported.",
      "A filled surface takes no hairline. Before adding one beside a plate or a chip, check `src/lib/glyph-plate.ts`. The plate's fill is the division.",
      "Do not hand-roll `h-px bg-border` at a new call site. Every rule in the app runs through this component, which is what makes a token change reach all of them at once.",
      "The thick weight only exists horizontally. Asking for it on a vertical rule silently gets you the hairline.",
      "`decorative` changes no pixel, only the announced role, so it must not be built as a Figma variant.",
    ],
    dependencies: [
      {
        name: "radix-ui: Separator",
        href: "https://www.radix-ui.com/primitives/docs/components/separator",
        role: "supplies the root and the decorative/semantic role switch. The weight and inset axes, and the JS orientation branch, are this repo's.",
      },
    ],
  },
  "ui/sheet": {
    summary:
      "A panel that slides over the page from an edge.",
    usage: {
      use: [
        "A panel that comes in from an edge of the window and holds the reader's attention until it is dismissed.",
        "The narrow-window form of a surface that is a fixed part of the layout at desktop widths.",
      ],
      avoid: [
        "A centred task dialog. Every create, edit and confirm flow in this app uses `ui/action-modal` instead.",
        "A panel that should sit beside the content rather than over it. `right-panel/right-panel` is part of the layout and pushes the canvas, which is a different promise from covering it.",
        "A short list of actions off a control. That is `ui/dropdown-menu`, which costs no scrim.",
      ],
    },
    placement: [
      "`side` picks the edge and everything that follows from it: which two corners are rounded, which single border is drawn, and which direction the panel slides from. The default is the right edge.",
      "Left and right fill the height and take three quarters of the window's width. Top and bottom fill the width and take their height from their content.",
      "The scrim covers the whole window at z-index 120 and the panel sits above it at 130, so both clear the app chrome. The scrim is a flat fill with no blur.",
      "Both are portalled out to the end of the document, so the panel is never clipped by whatever opened it.",
    ],
    responsive: [
      "Left and right stop growing at 24rem from the `sm` breakpoint up. Below it they stay at three quarters of the window.",
      "The default drawer is sized by the viewport. SheetContent presentation=page fills the compact viewport with safe-area spacing; use it for persistent detail readers with Back.",
    ],
    interaction: [
      {
        trigger: "Open",
        result:
          "The scrim fades in over 150ms while the panel slides in from its edge over 200ms. Reduced motion takes both to zero and the panel simply appears.",
      },
      {
        trigger: "Escape, or a press on the scrim",
        result: "The sheet closes and its content leaves the page rather than being hidden.",
      },
      {
        trigger: "Close",
        result:
          "The panel slides back out to its edge and the scrim fades, then the content unmounts. Anything the reader typed into it is gone unless the surface kept it.",
      },
      {
        trigger: "Swipe the panel toward its edge",
        result:
          "Nothing. There is no drag-to-dismiss and no rubber band, which is the one place this differs from the platform sheet it resembles. Escape, the scrim and the corner close are the only ways out.",
      },
      {
        trigger: "Scroll the page behind it",
        result:
          "The page is locked while the sheet is modal, so the content underneath holds still rather than sliding away under the scrim.",
      },
      {
        trigger: "Turn off the modal behaviour",
        result:
          "The rest of the page stays interactive and focus is not trapped. It is a behaviour switch only: the panel is painted identically.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Escape", result: "Closes the sheet." },
        { keys: "Tab", result: "Cycles inside the panel while the sheet is modal, and walks back out into the page when it is not." },
      ],
      focus: [
        "Opening moves focus into the panel and closing hands it back to whatever opened the sheet.",
        "The corner close is a ghost icon button, so it takes the shared focus ring rather than one of its own.",
      ],
      semantics: [
        "The panel is `role=\"dialog\"`, labelled by its title. Always render a title: the left panel's mobile sheet supplies a visually hidden one rather than skipping it.",
        "The corner close draws only an ×, so it carries a visually hidden \"Close\" label.",
      ],
      gaps: [
        "Radix generates the `aria-labelledby` and `aria-describedby` ids whether or not a title and description are rendered. A sheet missing either one points at an element that is not there, and a screen reader is left with nothing where a name or a description should be.",
      ],
    },
    implementation: [
      "The scrim is emitted by the content and is never composed by hand. There is no exported overlay part.",
      "The corner close is an instance of the ghost `icon-sm` button. Change it there, not here.",
      "The footer is `mt-auto`, so it sits on the bottom edge of the panel's flex column whatever the content height.",
      "The portal target comes from `usePortalContainer`, undefined in the app and so resolving to the document body. The /ds cells override it per specimen so that nine open sheets do not each cover the whole page.",
      "The only shipped consumer is the sidebar's mobile branch, gated on a viewport media query. Like `ui/skeleton`, it must not get a Figma master.",
    ],
    dependencies: [
      {
        name: "radix-ui: Dialog",
        href: "https://www.radix-ui.com/primitives/docs/components/dialog",
        role: "supplies the open state, the portal, the focus trap, the Escape handler and the labelling wiring. The edge geometry, the scrim token, the slide and the corner close are this repo's.",
      },
    ],
  },

  // ── Rows & headings ───────────────────────────────────────────────────
  "ui/list-row": {
    summary:
      "An item’s icon, title, details, and actions in one row.",
    usage: {
      use: [
        "Every index list on the canvas: the project-details lifecycle stage sections, the Chats index. One row grammar, four slots, always in that order.",
        "A row that opens something, whether that is a view inside the app or a page on the web. Both are the same row and both are one tab stop.",
        "A row that carries a small piece of trailing information such as a last-active time, since the add-on keeps its own column and does not move when the controls appear.",
        "A list that is genuinely read as a list. It is a static row, so it makes no promises about columns lining up between one row and the next.",
      ],
      avoid: [
        "A row in the left panel. The panel floats its controls over the row and this one holds a slot open for them; use `left-panel/b2-sidebar-menu-button` there.",
        "A row in a table with shared column widths. That is `project-details/portfolio-row`, where the widths belong to the column rather than to the row.",
        "Putting a border on the leading plate. It carried one only because the old lighter rung dissolved under the row hover; the current rung does not.",
      ],
    },
    interaction: [
      {
        trigger: "Hover the row",
        result:
          "A full-bleed wash arrives behind the whole row, the controls fade up in their reserved slot, and the mark on the leading plate darkens from quiet grey to full. Nothing moves, because the slot was always there.",
      },
      {
        trigger: "Focus anything inside the row",
        result:
          "The same wash. Focus by keyboard lands first on the invisible open target that covers the row, which draws its own ring on the row's outline; Tab again and the controls take their own stops.",
      },
      {
        trigger: "Press the row",
        result:
          "It opens. A row with a web address opens it in a new tab; a row with a handler runs it in place. There is no depression and no scale, so the arrival of the next view is the feedback.",
      },
      {
        trigger: "Press a control in the trailing slot",
        result:
          "Only the control fires. The controls sit above the invisible open target, so the row underneath does not also open.",
      },
      {
        trigger: "Give the row neither a web address nor a handler",
        result:
          "No wash, and no open target is mounted at all. A row that does not go anywhere does not pretend to.",
      },
      {
        trigger: "Touch",
        result:
          "The controls are permanently visible. There is no hover on a finger, so the shared reveal contract lights them at rest rather than hiding a row's only actions behind a gesture that cannot happen.",
      },
      {
        trigger: "Drag the row, or open a menu from one of its controls",
        result:
          "The controls stay lit for the whole gesture. A cluster that vanished mid-drag or the moment its own menu opened would take the menu with it.",
      },
      {
        trigger: "Truncate the title",
        result:
          "It is cut with an ellipsis and nothing recovers it: no tooltip, no title attribute. Where the full name matters, wrap it in `ui/truncated-title`.",
      },
    ],
    placement: [
      "Keep `actions` inboard of `trailing`. The add-on is the row's outermost column, and a column of last-active times only reads as a column while every row shares one right edge.",
      "The hover highlight bleeds past the text measure, but by how much is the CALLER's business. The two surfaces sit on different content axes, so the inset arrives through `className` and the overlay inherits the row's radius.",
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Reaches the row itself first, then each control in the trailing slot in turn." },
        { keys: "Space / Enter", result: "Opens the row, in a new tab when it points at a web address." },
      ],
      focus: [
        "The whole row is one tab stop: an invisible link or button covering the row, under the content, with the actions above it. The reader Tabs to the row, then to each action.",
        "The row's ring is drawn on that invisible target and inherits the row's corner radius, so it traces the row rather than a rectangle inside it.",
        "Focusing a control also lights the row wash, so the reader can see which row the focused control belongs to.",
      ],
      semantics: [
        "`openLabel` is required, because the open target has no text of its own. Without it the row would announce as an unnamed link.",
        "The leading plate is `aria-hidden`. It is a backdrop for a mark, and the row's title already names the thing.",
      ],
      gaps: [
        "The title, subtitle and leading mark are not inside the link, so a screen reader reading the row's open target hears only the label the surface passed and not the row's own text. Make that label say the thing's name.",
        "A row that opens a web address opens it in a new tab with no warning in its label, and nothing here adds one.",
        "The truncated title has no title attribute and no tooltip, so a cut-off name is unrecoverable.",
      ],
    },
    implementation: [
      "The plate takes its fill and radius from `src/lib/glyph-plate.ts` and declares neither itself. A new plate imports the same owner and adds its file to `PLATE_CALL_SITES` in `scripts/verify-glyph-plate.mjs`.",
      "Passing `actions` is what emits `data-trailing-row`, so a row with no actions opts out of the shared reveal contract entirely.",
      "The reveal itself is not written here. `[data-trailing-row] [data-trailing-actions]` in `globals.css` owns the opacity, the pointer events, the coarse-pointer branch and the drag and menu-open holds, so every row family in the app reveals on the same rules.",
      "The subtitle is the 12px rung, not the 14px workhorse. At 14 against a 16px title the two lines read as one paragraph of equal weight rather than as a name with its provenance under it.",
      "The plate's mark recolours through a group hover on the row, so a leading child that stops the hover propagating will freeze the mark grey.",
      "`actions` sits INBOARD of `trailing`, never outboard. The trailing add-on is the row's outermost column, and the last-active times only read as a column while every row shares one right edge.",
      "Do not float the actions cluster over the row the way the sidebar's overlay does. A canvas row has the measure to hold the slot open, which is what keeps the add-on from shifting when the cluster appears.",
      "Do not compose `openLabel` at the call site for an artifact row. `detail-row` and `stage-detail` both said \"Open details for …\" for anything that was not Drive-backed, which promises a reader on every docking row: a screen-reader user heard \"Open details for … motion spec\", pressed it, and landed in a chat with the prototype in the panel.",
    ],
  },
  "ui/drivers-cell": {
    summary:
      "The people responsible for a project.",
    usage: {
      use: [
        "Every table that reports who drives a project: the portfolio row, the priorities board, and the space execution table. All three render this one component, which is what keeps a face behaving identically wherever it appears.",
        "Read-only columns as well as interactive ones. Omit the open callback and the faces stay profile-card triggers a Tab can still reach.",
      ],
      avoid: [
        "A project's whole team. This is a table cell with a hard cap of three; for the header's team use `ui/team-facepile`.",
        "A fourth private copy. The three tables each grew their own once and the copies drifted. The execution table's faces ended up decorative, with no hover growth and no profile card, which read as a bug the moment the same pile in the neighbouring table did respond.",
        "A single person outside a table, where a lone face and its card is `ui/person-avatar` plus `ui/member-profile-card` and needs none of the overlap, the cap or the two shapes.",
      ],
    },
    placement: [
      "The faces overlap by a fixed negative offset and each carries its own z-index, so the first driver sits on top and the \"+N\" token sits behind all of them.",
    ],
    responsive: [
      "Both shapes are always in the DOM and one is hidden by a class: stacked below `lg`, overlapped pile from `lg` up. The switch is a class, so a row does not remount its people when the table is resized.",
      "The pile is capped at three faces plus the overflow token, which is what keeps the column's width the same on every row of the table.",
    ],
    interaction: [
      {
        trigger: "Hover a face",
        result:
          "It grows in place on its own centre, with no Y shift and no lifting above its neighbours, and that person's profile card opens.",
      },
      {
        trigger: "Focus a face by keyboard",
        result:
          "The profile card opens too. That is the whole reason a face stays tabbable even in a table with nothing to click.",
      },
      {
        trigger: "Click a face, where the table supplies an open handler",
        result:
          "Opens that table's drivers view. Without a handler the face is not clickable and does not pretend to be.",
      },
      {
        trigger: "Click the \"+N\" token",
        result:
          "Opens the roster of the drivers hidden behind it, unless none of those names resolved to a person record, in which case there is nothing to list and the token is just a count.",
      },
      {
        trigger: "A driver the member directory does not know",
        result:
          "Keeps an initials chip in the same seat, with no profile card behind it. A name that cannot be matched still renders as a person rather than as a gap.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Reaches each face in turn, in whichever shape is painted. Every face is its own stop." },
        {
          keys: "Enter / Space",
          result:
            "Activates a face, but only where the table supplies an open handler. That is the configuration in which the face is a real button.",
        },
      ],
      focus: [
        "Each face draws its own focus ring on the round avatar box.",
        "A face with nothing to click still takes a tab stop, so the profile card is reachable without a pointer.",
      ],
      semantics: [
        "The pile is a labelled group naming every driver, and the names are repeated in screen-reader-only text beside the faces so they survive the overlap.",
        "A face is labelled \"{name} profile\"; the overflow token is labelled with its count and the names behind it.",
        "An unmatched name's initials chip is labelled \"Driver: {name}\" rather than being left as two letters.",
      ],
      gaps: [
        "In the pile shape the driver names are announced twice: once from the group's label and once from the screen-reader-only list inside it.",
        "The stacked shape has no group wrapper and no label at all, so below `lg` nothing says this column is the drivers.",
        "In the read-only configuration a face is a generic element with a tab stop and a label but no role. A name on a generic element is not reliably announced, so focus can land on a face that says nothing.",
      ],
    },
    implementation: [
      "Fill it through `driverDisplays(members)` or `resolveDriverDisplays(names)`. The second is the fallback when a row knows who but not which person record, and it is what keeps an unmatched name rendering as a person.",
      "`onOpen` changes what a face IS, not just what it does: present, it is a real button with its own Enter/Space handler; absent, it is a focusable token carrying `data-row-token`, which is how an enclosing row's click guard knows the click was meant for the face and not for the row.",
      "The narrow lockup takes the same `onOpen` for exactly that reason. When it did not answer the row guard, clicking a face worked on a wide screen and navigated the row on a narrow one.",
      "`DRIVER_HOVER_SCALE` is exported and published per face as `--hover-scale`, matching the project header facepile's design default so the two piles cannot drift. Do not hardcode the number at a call site.",
      "Faces are keyed by index on purpose: driver names repeat, so name keys would collide.",
      "Both shapes stay in the DOM and the breakpoint switch is a class, not a branch. A row therefore does not re-mount its people when the table is resized, and neither pile loses an open profile card mid-drag.",
      "The hover growth is a CSS transform transition on the face itself. No motion library is involved, and the profile card it summons is a hover-card primitive opened by a real pointer enter.",
    ],
  },
  "ui/section-heading": {
    summary:
      "A heading for a section of the page.",
    usage: {
      use: [
        "The section header on every project surface: Home, the Area and Product Group portfolio, Chats, Automations, and the project overview.",
        "The largest tier for a section a reader scans the page for. It is the only one that carries full-strength text, which is what makes it findable at a glance.",
        "The two smaller tiers inside a section that already has a header, where the heading is there to sort the content rather than to be found.",
        "Anywhere a section has to be linkable, since the heading is what a sticky nav scrolls to and what a shared address lands on.",
      ],
      avoid: [
        "A fourth tier. Below the smallest one the only step left is body text, which would read as a paragraph.",
        "Choosing the size to get the look you want. The size and the rank in the page outline move independently, so pick each on its own terms and the outline never skips a level.",
        "Titling a whole page. That is `project-details/space-header` on a space and `project-details/details-header` on a project, both of which carry more than a name.",
        "Labelling a single control or a field. A quiet uppercase label is `ui/meta-badge`, and a form field owns its own label.",
      ],
    },
    interaction: [
      {
        trigger: "Hover, press or focus",
        result:
          "Nothing at any of them. This is a static heading with no states and no tab stop, even when a section nav is scrolling to it.",
      },
      {
        trigger: "Run out of width",
        result:
          "The name is cut with an ellipsis on one line. It never wraps, and nothing recovers the cut text: no tooltip, no title attribute.",
      },
    ],
    responsive: [
      "Every tier truncates. The heading is a label on a column, not a paragraph, so a long section name is cut rather than wrapped.",
      "The type does not step down at a breakpoint. A narrow column gets the same size and simply truncates sooner, so a heading that must survive a narrow canvas needs a shorter name.",
    ],
    accessibility: {
      semantics: [
        "`as` is the RANK and `tier` is the LOOK, and they move independently, which is what lets a heading look right without breaking the document outline.",
        "The rank defaults to `h2`, which is right for a top-level section on a page whose `h1` is the page title, and wrong the moment the heading is nested. Set it explicitly rather than inheriting the default into a subsection.",
        "`id` is the anchor a sticky section nav scrolls to, so it is also what makes the section addressable.",
      ],
      gaps: [
        "A truncated heading has no `title` and no tooltip, so a section name cut off by the column is not recoverable by hovering it.",
        "Nothing links the heading to the region it titles. A section that should be announced as a landmark needs the surface to add that itself.",
        "The two smaller tiers are muted text. They clear the contrast bar for their size, but they are not the tier to reach for when a heading has to be read at a distance.",
      ],
    },
    implementation: [
      "`as` and `tier` are independent axes: `as` picks the element for the document outline, `tier` picks the size. Choose them separately, so a heading can sit deep in the outline and still be the largest thing on the card.",
      "Use `sectionHeadingStyle(tier)` when a heading needs its own markup, rather than copying the type values. The tier owns the type and `className` is layout only.",
      "The tier map is the single owner of size, weight and colour for all three. Changing a heading's look means editing that map, not adding a class at one call site, or the surfaces drift apart.",
      "The top tier is the only one on full-strength text; the other two are muted by design, so do not recolour one of them to make a subsection stand out. Promote the tier instead.",
    ],
  },

  // ── Overlays ──────────────────────────────────────────────────────────
  "ui/dropdown-menu": {
    summary:
      "A short menu of actions or choices.",
    usage: {
      use: [
        "A short list of actions on one object: a list row's trailing cluster, a card's overflow menu, an access-control picker. It is the most-reached-for overlay in the app.",
        "A set of options where one is ticked, or several are, since the menu can carry both a radio group and a checklist.",
        "Actions that would crowd the surface if they were all buttons, and that the reader only needs once they have decided to act on that object.",
        "A destructive action inside that list, which gets a red row and a red wash rather than being hidden or dressed up as an ordinary one.",
      ],
      avoid: [
        "Naming a control in one line. That is `ui/tooltip`, which needs no click.",
        "A decision that needs explaining or a Cancel beside it. `ui/action-modal` gives you a title, a body and a footer.",
        "A field in a form. The modal's own select is the platform's picker, so it works with a finger; this menu's rows do not grow on touch.",
        "A full-height list of destinations on a narrow window. `ui/sheet` comes in from an edge and takes the width.",
      ],
    },
    interaction: [
      {
        trigger: "Hover a row with a mouse",
        result:
          "Radix moves real DOM focus onto it, so the wash is a `:focus` rule and not a `:hover` rule. Pointer and keyboard share one highlight, and only one row can carry it at a time.",
      },
      {
        trigger: "Choose a row",
        result:
          "The whole menu closes, submenus included, and focus goes back to the trigger. Calling `event.preventDefault()` inside `onSelect` is the only way to keep it open.",
      },
      {
        trigger: "Open the menu",
        result:
          "At Radix's default `modal`, the rest of the document is given `aria-hidden` and body scroll is removed for as long as it is up. Pass `modal={false}` when the menu must not take the page hostage. The rendered tree and every class are identical either way.",
      },
      {
        trigger: "Type while the menu is open",
        result:
          "Typeahead jumps to the row whose text starts with what you typed. It reads the row's own text content, so an icon-only row is unreachable this way unless you pass `textValue`.",
      },
    ],
    placement: [
      "`align` defaults to `start` here. Radix's own default is `center`, so a call site written against the Radix docs lands one step off.",
      "Radix positions the surface as `position: fixed` from viewport coordinates and portals it, so no ancestor's `overflow` clips it, and no ancestor transform carries it either.",
      "Collisions are handled for you: the popper flips the side, and the surface caps itself at `--radix-dropdown-menu-content-available-height` with `overflow-y-auto`, so a long menu near the bottom of the window scrolls instead of running off it.",
      "The zoom-in grows from `--radix-dropdown-menu-content-transform-origin`, which is the corner nearest the trigger. Overriding the origin detaches the entrance from the button that caused it.",
    ],
    responsive: [
      "`min-w-48` floor, and a ceiling at `--radix-dropdown-menu-content-available-width`. Submenus have their own `min-w-36` floor.",
      "Rows are `whitespace-nowrap` under an `overflow-x-hidden` surface. A label longer than the available width is CLIPPED: not wrapped, and not ellipsised. Shorten it at the call site.",
      "A row is 36px tall (`py-2` on 20px text) at every width, and there is no coarse-pointer branch. It stays 36px on touch, against the 44px targets the modal segmented control uses (`min-h-11` in `action-modal.tsx`).",
    ],
    accessibility: {
      keyboard: [
        { keys: "Enter / Space / ↓", result: "On the trigger: opens the menu and puts the highlight on the first row." },
        { keys: "↑ ↓", result: "Move between rows. `loop` is left at Radix's default of `false`, so the highlight stops at the ends rather than wrapping." },
        { keys: "Home / PageUp, End / PageDown", result: "Jump to the first and the last row." },
        { keys: "Letters", result: "Typeahead to the first row whose text matches." },
        { keys: "→ / ←", result: "Open and close a submenu. Direction-aware: the pair swaps in RTL." },
        { keys: "Enter / Space", result: "On a row: selects it and closes the menu." },
        { keys: "Escape", result: "Closes and returns focus to the trigger." },
      ],
      focus: [
        "Radix traps focus inside the surface while it is open and restores it to the trigger on close. Nothing here is hand-written.",
        "The row highlight IS focus. Nothing paints on `:hover`, which is what keeps the mouse state and the keyboard state from being two different treatments.",
      ],
      semantics: [
        "Radix gives the trigger `aria-haspopup=\"menu\"` and `aria-expanded`, the surface `role=\"menu\"`, and rows `role=\"menuitem\"`. Checkbox and radio rows become `menuitemcheckbox` / `menuitemradio` with `aria-checked`.",
        "A disabled row gets `aria-disabled` as well as the 50% wash, so the state is announced rather than only dimmed.",
      ],
      gaps: [
        "`DropdownMenuLabel` is a plain `<div>` in Radix, and neither wrapper wires its id to `DropdownMenuGroup`'s `aria-labelledby`. A captioned group is announced as an unnamed group with a loose line of text above it.",
        "The focus indicator is a fill and not a ring: rows carry `outline-hidden`, and the whole signal is `bg-accent` (`--sem-background-secondary-weakest`), a few values off the popover white behind it. Destructive rows read better because their wash is `destructive/10`.",
        "`usePortalContainer()` is undefined everywhere in the app, so every menu mounts at the end of `<body>`. Opened inside an `ActionModal` that puts it outside the dialog's DOM, and the modal's Tab trap only picks it up if the Content carries `data-action-modal-portal`. `access-controls.tsx` stamps both of its menus; a new call site that forgets it renders a menu nobody can Tab into.",
      ],
    },
    implementation: [
      "`DropdownMenuTrigger` renders no affordance of its own. Give it `asChild` and a real `ui/button`, or the menu hangs off an unstyled element.",
      "`DropdownMenuContent` already emits its own `DropdownMenuPortal`. Wrapping one round it by hand doubles the portal and detaches the popper from its trigger.",
      "Content publishes `--dropdown-menu-inner-radius` onto itself and every row reads it with `var(--radius-2xl)` as a fallback, so the inner corners stay concentric with the `p-1.5` padding. Change the padding and change the subtraction with it.",
      "The row wash is keyed on `:focus`, not on Radix's `data-highlighted`. Both fire together today because Radix focuses the row under the mouse; styling `data-[highlighted]` at a call site adds a second wash rather than replacing this one.",
      "Checkbox and radio indicators are absolutely positioned at `right-2` with `pr-8` holding their seat, so they sit on the TRAILING edge. `inset` is the other gutter: `pl-9.5` on the leading side, for rows that must line up with siblings carrying a leading icon.",
      "`CheckIcon` and `ChevronRightIcon` come from this repo's `lucide-react` alias (`src/components/icons/lucide-compat.tsx`, mapped in `tsconfig.json`), not from the npm package. Their extents differ.",
    ],
    dependencies: [
      {
        name: "radix-ui: DropdownMenu",
        href: "https://www.radix-ui.com/primitives/docs/components/dropdown-menu",
        role: "the popper, roving focus, typeahead, the submenu branch, and (in modal mode) the focus trap, the `aria-hidden` on the rest of the document and the scroll lock. Everything painted is this repo's: the surface, the row metrics, the destructive variant and the inner radius.",
      },
    ],
  },
  "ui/tooltip": {
    summary:
      "A brief label shown when a control is hovered or focused.",
    usage: {
      use: [
        "Naming an icon-only control. That is what most of the shipped call sites are for.",
        "Repeating a keyboard shortcut beside the name, as a small key cap the bubble reshapes itself around. `left-panel/sidebar-shortcut` is the key cap.",
        "A one-line clarification of a control whose label is already visible and already understandable without it.",
      ],
      avoid: [
        "Anything the pointer has to travel into. The bubble dies the moment the trigger loses hover, so for content with a link or a button in it use `ui/member-profile-card`, which stays up while you reach for it.",
        "A label a first-time reader needs. A tooltip is invisible until hover or focus and never appears on touch. If the control cannot be understood without it, give the control a visible label.",
        "Revealing a truncated list-row title. `ui/truncated-title` already owns that, and only reveals when the text is actually cut.",
        "Error text for a field. Nothing ties a tooltip to `ui/input`, so the failure would be announced to nobody; put the message under the field instead.",
      ],
    },
    interaction: [
      {
        trigger: "Hover a trigger",
        result:
          "Opens with no delay. The wrapper sets `delayDuration` to 0 where Radix ships 700, so the bubble is effectively part of the hover state.",
      },
      {
        trigger: "Click the trigger",
        result:
          "The bubble closes on pointer-down, and the focus that arrives from that same click does not reopen it. That is what keeps a tooltip from covering the menu the click just opened.",
      },
      {
        trigger: "Scroll anything that contains the trigger",
        result: "The bubble closes rather than drifting away from the control it belongs to.",
      },
      {
        trigger: "Open a second tooltip",
        result:
          "Opening one dispatches a document-level event that closes every other. Two bubbles cannot be up at once, anywhere on the page.",
      },
    ],
    placement: [
      "`side` defaults to `top` with a 6px `sideOffset`. Radix flips the side on collision and writes the result to `data-side`, which picks both the slide-in direction and the arrow's offset.",
      "The arrow is always rendered by `TooltipContent` and is nudged to sit under the bubble's chosen edge. A hand-added second arrow paints on top of the first.",
      "The bubble portals through `usePortalContainer()`, undefined in the app, so it lands on `document.body` and nothing in the trigger's ancestry can clip it.",
    ],
    responsive: [
      "`w-fit` with a `max-w-xs` ceiling. A long string wraps to a second line; it never truncates, so length is a copy decision rather than a layout one.",
      "Nothing appears on touch. The trigger's pointer handler returns early for `pointerType === \"touch\"`, so anything only the tooltip says is invisible to a coarse-pointer reader.",
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Focuses the trigger and opens the bubble. Blur closes it." },
        { keys: "Escape", result: "Closes the bubble while focus stays on the trigger." },
      ],
      focus: [
        "Focus never enters the bubble. `disableHoverableContent` is true, so there is nothing in there to reach and nothing to trap.",
        "The trigger carries `aria-describedby` only while the tooltip is open.",
      ],
      semantics: [
        "Radix renders a visually hidden copy of the children with `role=\"tooltip\"` and points the trigger's `aria-describedby` at it. The visible bubble is decoration; the hidden copy is what is read out.",
        "Because that copy is a re-render of `children`, a shortcut tooltip's kbd markup is announced verbatim. Pass `aria-label` on `TooltipContent` to substitute a clean string.",
      ],
      gaps: [
        "A tooltip is not an accessible name. The description is attached only while it is open, so an icon-only trigger still needs its own `sr-only` text or `aria-label`. Nothing in this component supplies one.",
        "There is no touch story at all. Both the open path and the description are gated on a fine pointer, so a coarse-pointer reader gets neither the bubble nor the `aria-describedby` it would have carried.",
      ],
    },
    implementation: [
      "`TooltipTrigger` renders a real `<button>` unless you pass `asChild`. Wrapping a `Button` without it nests a button inside a button.",
      "One `TooltipProvider` is mounted in `src/app/layout.tsx` for the whole app. Three product surfaces mount their own with `delayDuration={200}` (`action-bar.tsx`, `layout/details-header.tsx` and `project-details/space-header.tsx`), and the nearest Provider wins for its subtree, which is why some tooltips wait and most do not.",
      "The kbd treatment is a `has-data-[slot=kbd]` selector on the bubble, not a prop. Adding a `<SidebarShortcut>` child is what switches the padding and rounds the key cap.",
      "`disableHoverableContent` defaults to `true` here and `false` in Radix. Flipping it back re-enables the safe-polygon hover path and changes close timing across the whole app at once, because the Provider is one node in the root layout.",
    ],
    dependencies: [
      {
        name: "radix-ui: Tooltip",
        href: "https://www.radix-ui.com/primitives/docs/components/tooltip",
        role: "the popper, the delay timers, the close-on-scroll and close-on-pointer-down rules, and the hidden `role=\"tooltip\"` copy that `aria-describedby` points at. The inverted material, the arrow's shape and two inverted Provider defaults are this repo's.",
      },
    ],
  },
  "ui/action-modal": {
    summary:
      "A focused dialog with a title, content, and actions.",
    usage: {
      use: [
        "One decision the reader has to settle before carrying on: rename, delete, archive, share, invite. Every such flow in the app is one of these.",
        "Anything that wants a title, an optional supporting line, a scrolling body and a right-aligned action row in the workspace's own material.",
        "A form long enough to scroll, since the body scrolls on its own while the title and the actions stay put.",
        "Action success and failure use the shared transient toast queue. The root host stays available before sign-in and after sign-out; keep feedback out of modal bodies and the notification feed.",
        "Step navigation uses onBack in the header beside the title. Keep Back out of the scrolling body and reserve the footer for submitting or dismissing the decision.",
        "For account choice, compose WorkspaceAccountChoice: saved accounts have trailing sign-out actions, with configured sign-in providers, email and sign-up available directly. Do not add a reveal step just to show another way to continue.",
      ],
      avoid: [
        "A message with no decision in it. A modal takes the page hostage; if there is nothing to answer, say it in place.",
        "A surface the reader keeps open while they work. That is `right-panel/right-panel`, or `ui/sheet` on a narrow window.",
        "A menu of actions on an object. `ui/dropdown-menu` costs no scrim and no focus trap.",
        "Building a second modal shell. Put the content and the actions into this one; a new card floated by hand is a second answer to where a modal sits, how it holds focus and what colour its scrim is.",
      ],
    },
    interaction: [
      {
        trigger: "Open",
        result:
          "Every sibling of the modal root, all the way up to `<body>`, is given `aria-hidden` and `inert`, and body scroll is locked. The page behind stops being clickable, tabbable and scrollable until it closes.",
      },
      {
        trigger: "Open, one tick later",
        result:
          "Focus lands on the first focusable control that is not the close X. The X carries `data-modal-close` so autofocus can step past it. Focus is taken with `preventScroll`, because the card is in a fixed portal and scrolling it into view can only move the page behind it.",
      },
      {
        trigger: "Escape, or a click on the scrim",
        result: "Calls `onOpenChange(false)`. Both are built in, so a hand-added handler fires it twice.",
      },
      {
        trigger: "Close",
        result:
          "`AnimatePresence` runs the exit before the portal unmounts, and focus returns to whatever held it when the modal opened.",
      },
      {
        trigger: "Open a dropdown or hover card from inside the modal",
        result:
          "It portals to `document.body`, outside the dialog's DOM. Stamp `data-action-modal-portal` on it and the Tab trap folds it back in; without it the surface is on screen and unreachable by keyboard.",
      },
      {
        trigger: "Reduced motion",
        result:
          "The scrim fade and the card reveal both go to `duration: 0`. The rest frame is identical, so nothing is lost with the motion.",
      },
    ],
    placement: [
      "The positioner is `left: 0; right: 0` on BOTH placements. A modal is a window-level object: it must not slide sideways as the left panel collapses or the right panel opens, so `--canvas-left`, `--canvas-right` and `--right-panel-inset` are not read at all.",
      "`placement` chooses the VERTICAL box only. `canvas` insets it by `--canvas-top` / `--canvas-bottom` so the card clears the app chrome; `viewport` zeroes both and uses the whole window height.",
      "The card is not on dead centre. The centring grid carries `pb-[calc(10svh+1rem)]` against a `pt-4`, so the card rides about a tenth of the viewport above the middle: the optical centre, not the arithmetic one.",
      "The reveal scales from a `50% 40%` transform origin, above the card's own middle, so it grows toward where the title will be rather than out of its geometric centre.",
      "The root is `z-[11000]`, above every other overlay in the app.",
    ],
    responsive: [
      "`w-full max-w-lg`. Widen with `className`, which merges onto the card and not onto the root.",
      "The fixed-height grid reserves its top and bottom gutters, and the card uses max-h-full within the remaining grid area. The outer positioner never scrolls, so focusing a low field cannot move the title offscreen.",
      "Outer gutters go `px-3` → `sm:px-6`; the header and footer go `px-5` → `sm:px-6`. Nothing restacks. The card keeps its shape and only its margins change.",
      "Only the body scrolls (`min-h-0 flex-1 overflow-y-auto`). A second scroller inside `children` double-clips.",
    ],
    accessibility: {
      keyboard: [
        { keys: "Escape", result: "Closes, from anywhere in the document while the modal is open." },
        { keys: "Tab / Shift+Tab", result: "Cycles inside the card, wrapping at both ends." },
        { keys: "Tab, with focus somehow outside", result: "Pulls focus back to the first control in the dialog, or the last with Shift." },
      ],
      focus: [
        "On open, focus goes to the first focusable control that does NOT carry `data-modal-close`, so the reader lands on the real action instead of the X. Strip that attribute off the close Button and autofocus lands on the X.",
        "A modal with no focusable content at all focuses the card itself; that is what its `tabIndex={-1}` is for.",
        "On close, focus is restored to the element that held it before, with `preventScroll` for the same reason the open path uses it.",
        "The trap's roots are the card PLUS every visible element carrying `data-action-modal-portal`, which is how a portalled menu or hover card stays inside the cycle instead of falling out of it.",
      ],
      semantics: [
        "`role=\"dialog\"` with `aria-modal=\"true\"`, named by the `<h2>` through `aria-labelledby`.",
        "`aria-describedby` is wired only when `description` is passed. A modal whose explanation lives in `children` has a name and no description.",
        "Everything outside gets `inert` and `aria-hidden`, so a screen reader cannot walk out of the dialog into the page behind it.",
        "The close Button is icon-only and carries an `sr-only` \"Close\".",
      ],
      gaps: [
        "The Escape handler is on `document` and knows nothing about other modals. Open two and one press closes both; each also installs its own trap, so the second steals focus from the first.",
        "The scrolling body is a plain `div` with no `tabIndex`, so a long body containing no focusable controls cannot be scrolled by keyboard at all.",
        "Both the outside-`inert` isolation and the body scroll lock no-op when `isSpecimenMatrix()` is true. On /ds the modals are open but the document behind them is live. The specimen is honest about pixels and not about the trap.",
      ],
    },
    implementation: [
      "Not Radix. A raw `createPortal` to `document.body` with a hand-written scrim under an `AnimatePresence`, so Motion keeps full control of the transform entrance. There is no Dialog primitive here: the focus trap, the Escape handler, the scroll lock and the outside-`inert` are all hand-written, in this file and in `src/lib/overlay-state.ts`.",
      "Escape and click-outside are both already wired. Adding a handler of your own for either fires `onOpenChange(false)` twice.",
      "`onOpenChange` is held in a ref and the trap effect depends on `[open]` alone. Add the handler to the dependency array and every parent re-render tears the trap down and re-arms it, stealing focus mid-interaction, because callers pass a fresh inline function each render.",
      "`useCanvasInsetHost()` is required, not an optimisation. The subtree is portalled out of the shell and a React portal carries context, not DOM inheritance, so the `--canvas-*` tuple would never reach it. The tuple is deliberately not published on `:root`; the measured reason is in `src/lib/canvas-insets.ts`.",
      "The card's entrance variants come from `useModalRevealVariants()`, a module store the design-control \"Modal transitions\" folder writes to. Props and context cannot reach a portal mounted from all over the tree, which is why it is a store and not a prop.",
      "The scrim is one static token, `--workspace-overlay-scrim`. It has no dark value on purpose. Adding one is the two-derivations defect that the collapse onto `--sem-overlay-primary` closed.",
      "`data-squircle` opts the card into the Safari/Firefox superellipse polyfill in `squircle-field.tsx`. Chrome does it natively, so dropping the attribute changes the corner in two browsers and not in the one you are probably testing in.",
    ],
    dependencies: [
      {
        name: "motion: AnimatePresence, useReducedMotion",
        href: "https://motion.dev/docs/react-animate-presence",
        role: "keeps the card mounted through its exit and supplies the reduced-motion signal. The scrim's fade and the card's variants belong to this repo; Motion only tweens them.",
      },
    ],
  },
  "ui/external-link-hover": {
    summary:
      "An Open label that follows the pointer over external links.",
    usage: {
      use: [
        "Nothing to mount. It is already live: one instance in the root layout covers every anchor in the app, so any surface you add with off-site links gets it for free.",
        "Read this when you need to know why a link's cursor disappears, or what a reader sees before they leave the app.",
      ],
      avoid: [
        "Mounting a second one. There is exactly one for the whole app, and a second copy leaves two pills chasing the same cursor.",
        "Treating it as a general link tooltip. It says \"Open\" and nothing else; if the destination needs naming, name it in the link text or use `ui/tooltip`.",
        "Relying on it to tell a reader where a link goes. It is a pointer flourish, it never appears on touch, and the destination belongs in the link text.",
      ],
    },
    interaction: [
      {
        trigger: "Hover a link that leaves the app",
        result:
          "The native cursor is hidden and a small dark \"Open\" pill follows the pointer instead. A link counts as external when it is http(s) AND either opens in a new tab or points off-origin.",
      },
      {
        trigger: "Move between two external links without leaving either",
        result:
          "The pill hands over: the old anchor's attribute is cleared, the new one is stamped, and the pill keeps following. No flicker, because it never becomes invisible in between.",
      },
      {
        trigger: "Tab to an external link",
        result:
          "The pill parks under the link instead of at the pointer, and the link gains an `aria-describedby` pointing at it. The pointer path deliberately does not add that attribute, because a mouse user is not being read to.",
      },
      {
        trigger: "Hover one link while another is focused",
        result:
          "The pointer wins. On pointer-out the pill falls back to the focused link if there still is one, and hides otherwise.",
      },
    ],
    placement: [
      "`position: fixed` at `left: 0; top: 0`, moved only by `translate3d`. It is the one piece of floating chrome in the app that does not portal and is not anchored to its trigger.",
      "Pointer placement: 18px right and down of the cursor, clamped to an 8px gutter on all four edges. It never flips: near an edge it stops rather than crossing to the other side of the cursor.",
      "Focus placement: centred under the link, 8px below its box, flipping above only when there is no room below.",
      "`z-[1250]`: above the app chrome, below an open `ActionModal` at `z-[11000]`.",
    ],
    responsive: [
      "Gated on `(hover: hover) and (pointer: fine)` in two places: the component's pointer handlers and the `cursor: none` rule at globals.css:89-92. On touch nothing is stamped, nothing is drawn, and the native link behaviour is untouched.",
      "The pill is a fixed 68×28. Those numbers live in code as `TOOLTIP_WIDTH` / `TOOLTIP_HEIGHT` because the clamp maths needs them before layout, so restyling the width in CSS alone puts the clamp out by the difference.",
      "Window resize and any scroll (capture phase, passive) reposition the FOCUS placement only. The pointer placement is already following the pointer.",
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab, onto an external link", result: "The pill appears centred under the link and the link is described by it." },
        { keys: "Tab, away", result: "The description is removed and the pill hides." },
      ],
      focus: [
        "Focus is never taken. The pill is `pointer-events-none` and has nothing inside it to reach.",
        "The pill's id is ADDED to whatever `aria-describedby` the link already had, and removed again on blur without disturbing the other ids.",
      ],
      semantics: [
        "`role=\"tooltip\"`, with the `hidden` attribute while invisible, so it is out of the accessibility tree between uses.",
        "The `ExternalLink` glyph is `aria-hidden`. The announced string is the single word \"Open\".",
      ],
      gaps: [
        "\"Open\" is all it says. A keyboard reader is told the link opens something, not that it leaves the app and not where it goes. The destination has to be in the link text.",
        "Escape does not dismiss the focus pill. Nothing listens for a key; the only way to clear it is to move focus.",
        "`cursor: none` removes the pointer entirely while the pill is up, and the pill clamps at the viewport gutter. Near an edge the visible marker stops while the real pointer keeps going, so the two separate by up to the clamp distance.",
      ],
    },
    implementation: [
      "A singleton by construction: one `id=\"external-link-hover-tooltip\"`, one set of document listeners, mounted at `src/app/layout.tsx:390`. A second copy duplicates the id across the page and doubles the work on every pointer move.",
      "The state split is the point. Only `visible` is React state; the position is written straight onto the node's `style.transform`, so tracking the pointer costs no re-render.",
      "All three pointer listeners are registered `passive`, and the scroll listener `passive` + `capture`, on purpose. None of them calls `preventDefault`, and a non-passive `pointermove` makes the browser wait on this handler before it can scroll.",
      "Classification is cached per anchor in a `WeakMap` and re-verified only when `href` or `target` changes, because `new URL()` is the expensive half of the check and this runs on every hover in the app.",
      "The component owns the state and the stylesheet owns the cursor: `cursor: none` is a globals.css rule keyed on `data-external-link-hover`, not an inline style. Neither half works without the other.",
      "No library does any of this. There is no floating-ui and no tooltip package in the repo. The placement maths, the clamping, the anchor classification and the hand-off between the pointer and focus paths are all hand-rolled in this one file. The `ExternalLink` glyph comes from this repo's `lucide-react` alias (`src/components/icons/lucide-compat.tsx`, mapped in `tsconfig.json`), not from the npm package.",
      "Do not stamp `data-external-link-hover` by hand outside a /ds specimen. The component writes and clears it, and the globals.css rule keyed on it hides the native cursor, so a hard-coded one leaves a link with no pointer and no pill.",
    ],
  },

  // ── Status & feedback ─────────────────────────────────────────────────
  "ui/artifact-category-badge": {
    summary:
      "Shows the kind of work an artifact represents.",
    usage: {
      use: [
        "Saying what kind of work an artifact is, on a card band, an index row, or a details header.",
        "Anywhere the reader is scanning a mixed pile and needs to sort briefs from research from automations without opening any of them.",
        "The details header, where the label leaves the quiet uppercase register and sits in the same text style as the breadcrumb beside it.",
        "As a bare mark with no label, when the row is too tight for words and the artwork alone will do.",
      ],
      avoid: [
        "Saying how it renders. Document, analytics and design are `ui/artifact-kind-badge`, and the two answer different questions.",
        "Saying where the artifact is in its review. That is `ui/artifact-lifecycle-badge`.",
        "A tenth category. The vocabulary is nine and it is closed; a new kind of work is a change to that list, not a new badge beside it.",
      ],
    },
    interaction: [
      {
        trigger: "Hover, press or focus",
        result:
          "Nothing at any of them. It is a statement, not a control, and it takes no tab stop even when it sits on a row that is clickable.",
      },
      {
        trigger: "Change the artifact's category",
        result:
          "The label and the mark both change on the next paint, with no transition and no announcement. A reader watching the row sees it swap.",
      },
      {
        trigger: "Run out of width",
        result:
          "The label wraps to a second line. Nothing truncates and nothing ellipsises, so a badge in a tight column can grow the row taller.",
      },
    ],
    responsive: [
      "16px is the card-band default; the details header passes 14px with the inline variant. Both go through the same sizing hook, so the two sizes are the same decision made twice rather than two treatments.",
      "The mark does not scale with the type. A surface that raises the label size has to raise the mark's size with it or the pair goes out of balance.",
    ],
    accessibility: {
      semantics: [
        "The label is the meaning. The mark is decoration and repeats what the word already says, which is what keeps the badge readable without colour and without artwork.",
      ],
      gaps: [
        "The mark inside the badge is NOT hidden from assistive tech, unlike the standalone version of the same mark. A screen reader can announce an unnamed graphic before the label.",
        "Nothing announces a category change. There is no live region, so a badge that flips while the reader is on the page is silent.",
      ],
    },
    implementation: [
      "Three labels deliberately do not match their category id: `experiment` reads as Automation, `meeting` as Source, and a `design-feedback` template presents as Review. If one of those is wrong, `categoryPresentation` is the place, not the call site.",
      "It takes the whole card and derives the category itself, so a caller cannot pass a category that disagrees with the artifact. That derivation lives in `src/lib/artifact-lifecycle.ts` and is the one owner.",
      "`ArtifactCategoryIcon` is the same presentation without the shell, for rows that want the mark alone. It hides itself from assistive tech; the badge's copy does not.",
      "Every mark is drawn at the quiet stroke weight from `src/lib/icon-tokens.ts`. Do not set a stroke here, or this badge stops matching the rest of the eyebrow family.",
      "The glyph's size arrives as an INLINE style, so a Tailwind `size-*` class at the call site loses to it. Change the size through `iconStyle`; the details header does exactly that to drop from 16px to 14px.",
    ],
  },
  "ui/artifact-kind-badge": {
    summary:
      "Shows whether an artifact is a document, chart, or design.",
    usage: {
      use: [
        "The render kind, where the form of the thing is what the reader needs: a document to read, a dashboard to scan, a prototype to open on a phone.",
        "The minimized card and the reader chrome, which is where the three kinds have to be told apart at a glance.",
        "A surface that knows the kind but does not hold the whole artifact, since this badge asks for nothing more than the kind itself.",
      ],
      avoid: [
        "What the artifact is for. Three render kinds cannot carry nine categories; that is `ui/artifact-category-badge`.",
        "Where the artifact is in its review. That is `ui/artifact-lifecycle-badge`.",
        "A fourth kind. There are exactly three, and adding one is a change to the artifact model rather than a label at a call site.",
      ],
    },
    interaction: [
      {
        trigger: "Hover, press or focus",
        result:
          "Nothing at any of them. It is a statement, it takes no tab stop, and it does not respond to the pointer even when the card behind it does.",
      },
      {
        trigger: "Run out of width",
        result:
          "The label wraps rather than truncating. \"Design prototype\" is the longest of the three and is the one that will do it first.",
      },
    ],
    responsive: [
      "The mark is pinned to the shared action size and the label to the quiet uppercase register. Neither steps at a breakpoint, so the badge is the same size on a phone as on a wide canvas.",
    ],
    accessibility: {
      semantics: [
        "The label carries the whole meaning. Nothing here depends on the mark or on colour, so the kind survives a screen reader and a greyscale print alike.",
      ],
      gaps: [
        "The mark is not hidden from assistive tech, so a screen reader can announce an unnamed graphic before the word.",
        "There is no live region. A card whose kind changes says so silently.",
      ],
    },
    implementation: [
      "It takes a `kind` string, not a card. Nothing is derived here, so it is safe to render from a value you already have and there is no card shape to satisfy.",
      "The label for `design-prototype` is \"Design prototype\" and for `analytics-dashboard` is \"Analytics\", neither of which is the id. The map in this file is the one owner of that wording.",
      "It renders `ui/meta-badge` and declares no fill, border or padding of its own. Anything chip-shaped around it came from the call site's class.",
    ],
  },
  "ui/artifact-lifecycle-badge": {
    summary:
      "An artifact’s review status, shown with a word and colored ring.",
    usage: {
      use: [
        "Reporting where an artifact stands in its review, on a card, in the reader chrome, or beside its title in a list.",
        "A card that may not have a review state at all, since the pill simply does not render rather than showing an empty seat.",
        "Anywhere the same five states already appear elsewhere on the page, because the ring's colours come from the same source as the portfolio's review bar and cannot drift from it.",
      ],
      avoid: [
        "What kind of work the artifact is. That is `ui/artifact-category-badge`, and the two sit side by side saying different things.",
        "How the artifact renders. That is `ui/artifact-kind-badge`.",
        "A project's health or phase. That is `project-details/c4-status-pill`, which is a filled pill on a project rather than a ring on an artifact.",
      ],
    },
    interaction: [
      {
        trigger: "Hover, press or focus",
        result:
          "Nothing at any of them. It reports a state, it is not a control, and it never takes a tab stop.",
      },
      {
        trigger: "Give it no review state",
        result:
          "Nothing renders at all: no ring, no label, no reserved space. A row of badges closes up around the gap, which is why callers can render it unconditionally.",
      },
      {
        trigger: "Move the artifact along",
        result:
          "The word and the ring's colour both change on the next paint, with no transition and nothing announced.",
      },
    ],
    accessibility: {
      semantics: [
        "The dot is hidden from assistive tech and the label beside it carries the meaning, so the state survives without colour.",
        "Two of the five tones resolve to the same muted grey, so the ring alone cannot tell Draft from Archived. The word is doing that work, which is the reason the word is never optional.",
      ],
      gaps: [
        "There is no live region, so an artifact that moves from In review to Approved while the reader is on the page says nothing.",
        "Nothing here says what the state means or who can change it. The pill is a report, and the explanation belongs on the surface around it.",
      ],
    },
    implementation: [
      "This module ships ONE export. It used to carry a stage chip and a template chip alongside the review pill; nothing rendered them and both were deleted, so the pill is the module's whole surface.",
      "It returns nothing when the state is undefined, which is what lets a caller render it unconditionally instead of writing the guard again.",
      "The dot is a hollow ring, not a filled disc, and it opts out of the app-wide squircle so it stays a true circle at 6px. Keep the ring: if a second dot chip ever returns, shape is what separates them when their colours collide.",
      "The five tone colours come from `src/lib/artifact-lifecycle.ts` and are shared with the portfolio review bar. Recolour there, never here, or the two treatments drift.",
    ],
  },
  "ui/meta-badge": {
    summary:
      "A small label with an optional mark.",
    usage: {
      use: [
        "Naming what a thing IS, beside or above its title: an artifact's kind, its category, its lifecycle stage, the admin marker on a team roster row.",
        "Any new micro-label that will sit near those, so the set stays one shell instead of gaining a sixth hand-rolled eyebrow.",
      ],
      avoid: [
        "One of the four labels that already ship. Reach for the wrapper that owns the vocabulary (`ui/artifact-kind-badge`, `ui/artifact-category-badge`, `ui/artifact-lifecycle-badge`) rather than assembling a marker and a string again.",
        "A project's health. That is `project-details/c4-status-pill`, which is a filled pill and takes its colour from a leading dot.",
        "Something the reader clicks. A badge is a statement; for a clickable folder or project use `project-details/space-folder-chips`.",
      ],
    },
    interaction: [
      {
        trigger: "Hover, press, focus or touch",
        result:
          "Nothing at any of them. There is no state treatment here at all, and the badge never takes a tab stop, so it stays inert on a row that is itself clickable.",
      },
      {
        trigger: "Recolour the badge from the surface around it",
        result:
          "The marker changes with the text, because it is drawn in the inherited colour. That is the one thing this component does respond to.",
      },
      {
        trigger: "Run out of width",
        result:
          "The label wraps to another line. It never truncates and never ellipsises, so a long label in a tight column grows the row.",
      },
    ],
    responsive: [
      "Nothing here truncates. The label is a plain span in an inline flex row, so a long label wraps rather than ellipsizing. Keep these to a word or two, which is what every shipped caller does.",
      "The marker's gap collapses with the marker. A label-only badge is exactly the label, with no reserved leading seat, so a row of badges where only some have markers will not line up on a common text start.",
    ],
    accessibility: {
      semantics: [
        "It is plain text in the reading order, with no role and no live region. A lifecycle badge that changes as work moves along does not announce itself.",
        "The lifecycle badge's dot is hidden from assistive tech, which is correct: the dot's colour and its filled-versus-ring shape carry nothing the label does not already say in words. That only holds while the label keeps saying it.",
      ],
      gaps: [
        "The component has no opinion about the marker it is handed. A caller who passes an unlabelled, unhidden icon ships a badge that announces an image and then the word beside it, and nothing here will warn them.",
      ],
    },
    implementation: [
      "The whole component is a span, a gap and a text register. There is no fill, no border and no padding. Anything that looks like a chip arrived through `className` at the call site.",
      "Colour is inherited, not configured. The wrapper sets the muted foreground and the marker is expected to be `currentColor`, so recolouring the wrapper recolours the marker with it.",
      "The label register is `EYEBROW` from `lib/utils`, whose size and tracking are custom properties. `labelClassName` is merged AFTER it, which is the escape hatch the artifact category badge uses to leave the eyebrow register entirely.",
      "Nothing third-party is imported here. It is a span, a class merge and the shared register.",
    ],
  },
  "ui/skeleton": {
    summary:
      "A placeholder matching the shape of content that is loading.",
    usage: {
      use: [
        "A wait long enough to notice, where the shape of what is coming is already known.",
        "A layout that can be drawn at its final geometry before the data lands, so nothing shifts when it does.",
        "As an overlay that fades off something already mounted at its final size, rather than as a stand-in that gets swapped out.",
      ],
      avoid: [
        "A wait of unknown shape or unknown length. A single line of text is more honest than a false layout.",
        "An empty result, which is not a wait at all. Say so in words; `right-panel/panel-empty-state` is the pattern.",
        "A wait the reader started themselves by pressing something. The control should say it is working, and `ui/button` has no busy state, so the surface has to.",
      ],
    },
    interaction: [
      {
        trigger: "At rest",
        result:
          "Opacity oscillates between full and half on a two second loop, so this is one of the few things on this surface with no settled frame.",
      },
      {
        trigger: "Hover, press or focus",
        result:
          "Nothing. It is not a control and takes no tab stop, so a skeleton standing in for a button is not pressable while it waits.",
      },
      {
        trigger: "Reduced motion",
        result:
          "The global clamp in the app's stylesheet stops the pulse at full opacity. No branch is needed at the call site.",
      },
      {
        trigger: "The real content arrives",
        result:
          "Nothing here handles the change. The skeleton is removed or faded by the surface, so whether the swap is abrupt is that surface's decision.",
      },
    ],
    accessibility: {
      gaps: [
        "Nothing here announces that a wait is under way. The Drive frame stage hides its whole skeleton overlay from the accessibility tree at the call site, which is a decision each new use has to make for itself, or a screen reader is told nothing at all.",
      ],
    },
    implementation: [
      "One element and three classes: the pulse, a rounded box and the muted fill. Every dimension, and any radius override, comes from the call site.",
      "It has no height of its own. Rendered without a size it collapses to nothing and disappears silently, which is the one way to get this component wrong.",
      "The pulse is a plain CSS animation, so the app-wide reduced-motion clamp in `globals.css` freezes it for you. Do not branch on the preference here.",
      "The Drive frame stage layers it as an overlay that fades out, not a placeholder that is replaced, because the frame underneath is already mounted at its final geometry.",
      "The sidebar's menu skeleton rolls a random text width on every mount, which is why that composition has no deterministic capture. Do not repeat the pattern in new code.",
    ],
  },

  // ── Identity ──────────────────────────────────────────────────────────
  "ui/person-avatar": {
    summary:
      "A person’s photo, or their initials when no photo is available.",
    usage: {
      use: [
        "Every place a person appears: facepiles, roster rows, profile cards, mention results.",
        "As the trigger for a profile card or a menu, without wrapping it in another element to make that work.",
        "A person with no photo, who gets their initials on their own accent colour rather than a grey silhouette or a broken image.",
      ],
      avoid: [
        "A non-person image. A project, artifact or file thumbnail has its own preview treatment; an accent-filled circle with initials will read as a teammate.",
        "More than one person. For a set of people use `ui/facepile`, in a page header `ui/team-facepile`, and in a table `ui/drivers-cell`.",
        "Drawing your own circle. This is the single avatar the app uses for people, and a hand-rolled one loses the accent fill, the initials fallback and the dead-photo behaviour.",
      ],
    },
    responsive: [
      "There is no size prop. The diameter comes from the caller's class or inline style, and the initials size is a SEPARATE axis that has to be set to match. A caller that scales one and not the other gets initials that do not fit.",
      "Both axes accept whatever CSS the caller writes, so a facepile driving its diameter from a custom property passes a matching expression for the initials.",
    ],
    interaction: [
      {
        trigger: "A photo that loads",
        result: "It replaces the initials once it has finished loading, not before, so there is no half-drawn image.",
      },
      {
        trigger: "A photo that 404s or redirects to a login page",
        result:
          "The initials simply stay. The browser's broken-image glyph never appears, and this holds for failures that happen before the page has hydrated.",
      },
      {
        trigger: "Hover, press or focus",
        result:
          "Nothing of its own. Every growth, ring and profile card you have seen on an avatar belongs to the pile or the row around it, so a bare avatar is inert.",
      },
      {
        trigger: "Mark it as a control",
        result:
          "It takes a tab stop and can be focused, but it gains no key handler and no visible pressed state, so the surface still owns what Enter does and what focus looks like.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Reaches the avatar only when the caller has marked it as a button. The component then assigns the tab index itself, so a trigger avatar cannot be left unreachable by forgetting one attribute." },
      ],
      semantics: [
        "The photo's alternative text is the member's name.",
        "The initials fallback is real text, so it is announced as those letters, not as the person's name. On a photoless member that is what a screen reader gets unless the caller adds a label.",
      ],
      gaps: [
        "A button-marked avatar gets a tab stop but no key handler. Enter and Space do nothing unless the caller adds a handler. The header pile does and the access roster does not, so a keyboard user there lands on a control that never responds.",
        "There is no default label and no decorative default. A caller who neither names it nor hides it ships an avatar that announces the person's name in a place where the name is already written beside it.",
        "The initials colour is one fixed role with a 1px shadow behind it. Nothing checks its contrast against an arbitrary accent, so a new accent has to be checked by hand.",
      ],
    },
    implementation: [
      "It talks to the Radix avatar primitive DIRECTLY, with no wrapper in between, and paints the accent fill itself. A wrapper would change the fill, add a ring and impose a size scale.",
      "The image element only exists when the member has a photo URL; the fallback is always mounted with no delay. That pairing, not an error handler on an image, is what makes a dead URL harmless.",
      "The role prop is not styling. Setting it to button is what makes the component assign a tab index, which is how a hover-card trigger becomes keyboard-reachable.",
      "The round corner shape emits an attribute that opts the avatar OUT of the app's global squircle. The smooth value emits nothing and lets the squircle apply, so round is the explicit circle, not the default-looking one.",
      "Ref and extra span props are forwarded to the root, which is the requirement for being used as a Radix trigger child.",
    ],
    dependencies: [
      {
        name: "radix-ui: Avatar",
        href: "https://www.radix-ui.com/primitives/docs/components/avatar",
        role: "gives the load-state machine: the image is revealed only after a successful load and the fallback is shown until then. Only that comes from the package. The accent fill, the initials, the corner-shape attribute and the tab-index rule are this repo's.",
      },
    ],
  },
  "ui/facepile": {
    summary:
      "Overlapping teammate photos with a count of additional people.",
    usage: {
      use: [
        "Showing who is on something in a small horizontal space: a task row, a card preview, a compact list cell.",
        "Decorative mode inside a card whose whole surface is one click target, so the faces cannot steal the click.",
        "Interactive mode when the pile owns its own hit area and a reader might need to know who a face is.",
      ],
      avoid: [
        "A page header's roster. That is `ui/team-facepile`: larger faces, a hairline \"+N\" tray rather than a chip, and a click target that opens the team view.",
        "A list where every person needs a name beside them. A pile shows faces only; for named rows use the roster in `project-details/access-controls`.",
        "A single person. One face with no overlap is just `ui/person-avatar`.",
      ],
    },
    responsive: [
      "The face diameter is not limited to the shipped tiers. A host card can hand the pile any size, including one that itself scales with the card. Overlap, initials size and the \"+N\" chip all follow from it and are never set independently.",
      "The row never compresses. It is a fixed-size flex item, so in a tight row the text beside it gives way first.",
      "On a touch device the profile cards do not open at all: the underlying hover card ignores touch pointers. Interactive mode on a phone is a row of faces that respond to nothing.",
    ],
    interaction: [
      {
        trigger: "Hover an interactive face",
        result:
          "It grows in place on a centred origin, so the row's baseline never shifts, and the person's profile card opens above it. The pile does NOT re-layer: the face that was behind stays behind.",
      },
      {
        trigger: "Hover the \"+N\" chip",
        result:
          "A roster of exactly the hidden members opens. Not the whole team, only the tail that did not fit.",
      },
      {
        trigger: "Hover a decorative pile",
        result:
          "Nothing. The faces are pointer-transparent, so the pointer lands on whatever card is behind them and the card's own hover is uninterrupted.",
      },
      {
        trigger: "Pass an empty roster",
        result: "The component renders nothing at all. There is no zero state and no reserved space.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab, interactive mode", result: "Each face is its own stop, then the chip. A five-person pile at the default cap is four stops." },
        { keys: "Focus, interactive mode", result: "Opens that person's profile card. The hover card responds to focus, not only to the pointer." },
        { keys: "Esc", result: "Dismisses an open card." },
        { keys: "Tab, decorative mode", result: "Skips the pile entirely. Nothing in it is focusable." },
      ],
      focus: [
        "Focus is an OUTLINE here, not the app-wide ring, and that is deliberate. The surface ring around each face is an inline box-shadow, Tailwind compiles its ring to box-shadow too, and an inline declaration wins, so the ring never painted and these controls were keyboard-invisible. An outline is a separate property and coexists with it.",
        "The outline is offset clear of the 1.5px surface ring so the two do not read as one thick band.",
      ],
      semantics: [
        "Decorative faces are hidden from assistive tech outright, so a card is not announced as a list of unnamed images.",
        "An interactive face is named \"{name} profile\" and the chip \"{N} more: {names}\", both overridable. Task rows override the chip to say \"assignees\" so the announced name stays exact.",
      ],
      gaps: [
        "The row carries no group role and no label, so interactive faces are announced as N unrelated buttons with nothing saying they are one pile.",
        "In decorative mode the people are invisible to assistive tech by design. If the faces are the only place a name appears on that card, that information is simply not available. The card is expected to carry it in text.",
        "The links inside an open profile card cannot be tabbed to. See `ui/member-profile-card`.",
      ],
    },
    implementation: [
      "`interactive` is a STRUCTURAL branch, not a style flag: false renders bare avatars that are pointer-transparent and hidden from assistive tech, true wraps each face in a hover-card trigger and the chip in the overflow-roster trigger.",
      "The separating ring is a box-shadow spread, not a border, so it costs no layout and every face keeps its exact diameter.",
      "Derived sizes take two paths: with a numeric diameter they are rounded pixels, with a CSS length they become `calc()` expressions. Both are exercised by the specimens on this page.",
      "An empty roster returns null before anything renders. Callers that need a placeholder must supply it themselves.",
      "The overflow trigger is given the HIDDEN tail only, not the full roster.",
      "Nothing in this file imports a third-party package. The hover growth is a plain CSS transition on a custom property; there is no Motion here and no drag of any kind.",
    ],
  },
  "ui/team-facepile": {
    summary:
      "Teammate photos and an overflow count in a page header.",
    usage: {
      use: [
        "A page header that shows who is on the space and needs one obvious way into the full roster.",
        "When the count matters as much as the faces. The tray is what makes the row read \"these three people, and n more\" instead of ending on a fourth grey circle where a fourth person should be.",
      ],
      avoid: [
        "A card, a task row or any dense list cell. Reach for `ui/facepile`, which is smaller, has a decorative mode and ends in a chip rather than a tray.",
        "A pile with nothing behind it. Every face and the tray call the same open handler, so if there is no team view to open this is the wrong component.",
        "A read-only display of one person. That is `ui/person-avatar`.",
      ],
    },
    placement: [
      "Belongs in the header's trailing action group. In the space header it sits after a hairline rule that separates it from the actions and before the key-context pills.",
      "The pile's right edge is the TRAY's cap, not a face. The tray starts underneath the last avatar and runs out to the right, so aligning the pile to a neighbouring control means measuring to the cap.",
      "Profile cards open above the pile and flip below on collision, portalled out so a header with its own clipping does not cut them.",
    ],
    responsive: [
      "One size axis: a multiplier on the 32px base. Diameter, initials, ring width, the tray's tuck and the count's inset all scale from it together. There are no discrete steps and no breakpoint behaviour.",
      "How many faces are drawn is the caller's, clamped to at least one, so a pile that is nothing but a tray cannot happen.",
      "On a touch device the profile and roster cards never open, because the hover card ignores touch pointers. The tap still opens the team view, which is the important half.",
    ],
    interaction: [
      {
        trigger: "Hover a face",
        result:
          "It grows in place and that person's profile card opens above it. The stacking order is fixed: a hovered face does not lift to the front, because re-layering made the row flicker as the cursor crossed each seam.",
      },
      {
        trigger: "Hover the \"+N\" tray",
        result:
          "The same growth, and a roster of the hidden teammates opens. Only an inner layer scales. The anchor box stays exactly the same size, so the card does not track a growing box and jump as the pointer crosses into it.",
      },
      {
        trigger: "Click or press a face or the tray",
        result: "Opens the shared team view. Every part of the pile does the same thing.",
      },
      {
        trigger: "Open the team view from the space header",
        result:
          "The pile's tokens fly into the panel tab. The tray flies too, as the people who had no face up here. Otherwise the three drawn faces flew and the other eight simply appeared, which read as the pile half-emptying.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Each face in order, then the tray. The group itself is not a stop." },
        { keys: "Enter / Space", result: "Opens the team view, from a face or from the tray alike. The default scroll is suppressed." },
        { keys: "Focus", result: "Also opens that face's profile card, or the tray's roster of hidden members." },
      ],
      focus: [
        "The faces focus with an OUTLINE and the tray with the app's ring, and the split is not an oversight: each face carries an inline box-shadow for its surface ring, which beats the class Tailwind compiles a ring into, so on the faces the ring never painted. The tray's outer span has no inline box-shadow, so there the ring works.",
        "The outline is offset clear of the surface ring so the two do not merge into one band.",
      ],
      semantics: [
        "The row is a group whose name pairs the word Team with a member count, and that count is the WHOLE roster rather than the faces drawn.",
        "The group is deliberately non-interactive so the hover-card triggers inside it are never nested in a button.",
        "Each face is named \"{name} profile; open team\" and the tray \"{N} more team members; open team\". The name states both what pointing does and what pressing does.",
        "The tray's invisible sizing copy of the count is hidden from assistive tech, so the number is not read twice.",
      ],
      gaps: [
        "There is no key that opens a profile card on its own. Focus opens it, but Enter opens the team view, so a keyboard user who wants only the card has no deliberate way to ask for one.",
        "The tray announces a count, not names. Who the hidden people are exists only inside the hover card, whose contents are not tabbable.",
      ],
    },
    implementation: [
      "The 32px base, its 12px initials, its 2px ring and the 30% overlap are module constants. Everything else derives from them: the tuck, the count's padding, the negative margins. A size change carries the whole shape with it.",
      "The count's left inset runs 2px tighter than its right. Both ends are measured the same, but the left is read against the last avatar's CURVE, which falls away from the digits, so an equal measure reads left-heavy.",
      "The tray is two spans on purpose: a fixed-size outer anchor, sized by an invisible copy of the label, and an inner absolutely-positioned layer carrying the border, the fill and the hover scale. Moving the scale onto the outer span makes the hover card chase a resizing anchor.",
      "The tray sits at the BOTTOM of the stack against the faces' descending order, and is rounded on the outer end only. The square left end is the head that runs under the last avatar; a curve there showed up as two horns of stroke escaping above and below the face.",
      "The tray's fill is an inline colour inside its own hairline so it can be recoloured independently of the faces. The space header passes the secondary wash its neighbouring pills wear, not an avatar grey. An avatar grey reads as one more circle in the row instead of the container the faces sit in.",
      "Team avatars stay in their own surfaces. Opening the team panel does not register seats, clone photos, or run an arc flight.",
      "Sizing, hover scale and tray colour arrive as one settings object driven by the design controls through the project shell, not as individual literals at the call site.",
    ],
  },
  "ui/member-profile-card": {
    summary:
      "A person’s profile shown beside their photo.",
    usage: {
      use: [
        "Wrapping a person's photo anywhere their identity might need expanding: facepiles, roster rows, header piles.",
        "The overflow variant for the hidden tail of a pile, passed only the members that did not fit.",
        "Inside an action modal, with the modal-portal flag set, so the modal does not close when the card is touched.",
      ],
      avoid: [
        "Anything that must open on a click or stay open while it is read. Neither variant can be held open; for a click-driven person surface use `ui/dropdown-menu` or a modal.",
        "Carrying information that exists nowhere else. The card is supplementary and cannot be tabbed into, so a name or a role that only appears here is effectively missing.",
        "A tooltip's job. For a one-line label on an icon control use `ui/tooltip`, which is lighter and opens faster.",
      ],
    },
    placement: [
      "Opens ABOVE the trigger, centre-aligned, 12px clear of it, keeping 16px from the viewport edges and flipping below when there is no room above.",
      "Portalled out of the trigger's tree at a high stacking level, so it escapes a card's or a header's clipping and paints over an open modal.",
      "The modal-portal flag marks the content so an enclosing action modal does not read a pointer-down inside the card as an outside click and close underneath it.",
    ],
    responsive: [
      "Both cards are fixed width: 320px for the profile, 288px for the overflow roster. Neither adapts to the trigger's size or the viewport's.",
      "The overflow roster caps its height and scrolls; the profile card does not scroll, and every long value truncates to a single line rather than wrapping.",
      "On a coarse pointer neither card opens. The underlying hover card excludes touch pointers, and the trigger suppresses the touch default, so tapping a face does nothing here. Whatever the trigger itself does on tap is all that happens.",
    ],
    interaction: [
      {
        trigger: "Point at the trigger",
        result: "The card fades and zooms in from the trigger's side after 140ms.",
      },
      {
        trigger: "Move the pointer off",
        result:
          "It closes after 90ms, enough grace to cross the gap between the trigger and the card without it vanishing.",
      },
      {
        trigger: "Select text inside the card",
        result:
          "Selection is contained: the rest of the page is made unselectable while a drag is in progress, so the gesture cannot run away into the content behind.",
      },
      {
        trigger: "Any given person",
        result:
          "Their presence is DERIVED from who they are, not passed in. A member always shows the same status, tone and emoji. There is no way to put one person into another state.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Focus the trigger", result: "Opens the card. It responds to focus as well as to the pointer, so it is not pointer-only." },
        { keys: "Blur", result: "Closes it." },
        { keys: "Esc", result: "Dismisses an open card." },
      ],
      focus: [
        "Focus never enters the card. Everything focusable inside it is taken out of the tab order as it opens, so Tab from the trigger goes to the next control on the page.",
        "There is no focus trap and no focus restoration, because focus never left.",
      ],
      semantics: [
        "The component contributes no resting element of its own. Whatever the caller passes IS the trigger. That means the accessible name of the trigger is entirely the caller's responsibility, and an unnamed photo stays unnamed.",
        "The presence badge is decoration with no text: active, busy and away differ by a filled dot versus a crescent glyph, and the status is also spelled out in the line under the name.",
      ],
      gaps: [
        "The profile links cannot be reached by keyboard. They are real links, but they are given a negative tab index while the card is open. A keyboard user can open the card, read nothing of it, and never reach the two links it exists to offer.",
        "Neither export accepts an open or default-open prop, so the open surface cannot be pinned by a test, a harness or a caller. It has no specimen on this page for that reason.",
        "The card is not announced when it opens. There is no live region and no description wiring, so a screen reader user gets no signal that anything appeared.",
      ],
    },
    implementation: [
      "Both exports are thin wrappers: the trigger renders the caller's child in place of itself, so the child must forward a ref and DOM props. The app's person avatar does; a plain fragment or a text node will not.",
      "Everything the profile shows is derived from the member through one lookup in the workspace data module: presence, title, team, location, joined date, tenure and follower count. There is no prop for any of them.",
      "The overflow roster nests a profile card on each of its own rows, so hovering a row inside the roster opens that person's full card. Only the photo is the trigger, which is the app-wide rule.",
      "The enter and exit scale from a transform origin the positioner computes, so the card grows out of the corner nearest its trigger rather than from its own centre.",
    ],
    dependencies: [
      {
        name: "radix-ui: HoverCard",
        href: "https://www.radix-ui.com/primitives/docs/components/hover-card",
        role: "supplies the open and close delays, the portal, the collision-aware positioning, the Escape dismissal and the tab-index handling inside the content. All of that comes from the package, and this file adds only the surface and its contents, which is also why the missing open prop is not something this file can fix.",
      },
    ],
  },

  // ── Source marks ──────────────────────────────────────────────────────
  "ui/source-mark": {
    summary:
      "The logo or icon for a source.",
    usage: {
      use: [
        "As the artwork layer of a source container, when the plate, the bare mark and the stamp are all wrong for the surface and you are supplying the box yourself.",
        "In its monoline mode, when a surface wants every provider drawn in one ink instead of in provider colours.",
      ],
      avoid: [
        "Product surfaces. The supported entry points are `ui/source-glyph-brand-tile`, `ui/source-glyph-logo-mark` and `ui/source-stamp`; this is the layer underneath all three.",
        "A source the catalog does not list. The kind list is closed, so add the source to the catalog rather than passing the nearest match. The catalog is also where the accent comes from.",
      ],
    },
    interaction: [
      {
        trigger: "Hover, press, focus or touch",
        result:
          "Nothing at any of them. It is artwork with no states and no tab stop; anything that reacts around a source mark belongs to the container the mark was dropped into.",
      },
      {
        trigger: "Switch the app between provider colours and one ink",
        result:
          "The eight kinds that have bespoke artwork swap to a plain monoline stand-in. The other six were already monoline and do not change, so the two settings are indistinguishable for them.",
      },
      {
        trigger: "Fly a mark between two surfaces as one shared element",
        result:
          "It scales uniformly and lands without repainting, because every drawing sits on the same square box and the ink is corrected inside that box rather than by a transform on a wrapper.",
      },
    ],
    responsive: [
      "It has no size prop and fills its parent, so the parent must declare a real width and height. Given none it collapses to nothing.",
      "Every drawing sits on the same 24-unit box, so one number on that parent scales artwork, fills and stroke weight together.",
    ],
    accessibility: {
      semantics: [
        "Every drawing is hidden from assistive tech. The text beside it is what names the source.",
      ],
      gaps: [
        "There is no label prop and nothing checks that a name is nearby, so a surface showing only the mark conveys the provider to sighted readers alone.",
        "The monoline marks paint from the inherited text colour and the brand marks carry fixed provider colours. Nothing here checks either against the surface behind it.",
      ],
    },
    implementation: [
      "Every mark inks to the SAME extent whatever it is drawn from. Each drawing declares the ink extent it measures inside its own 24-unit box, and the window is widened around that drawing until its ink matches the page silhouette's 19 units, the reference the design owner picked, so the mark nobody complained about scales by exactly 1 and does not move.",
      "That correction is a viewBox change, never a CSS transform on a wrapper. The box the caller sized has to stay the only geometry in play, or the plate, the stamp's circle and a pile flight's shared element all start measuring something different.",
      "Measure rendered ink at the actual size and stroke width. The local lucide-react facade wraps the installed Lucide library; round caps extend beyond path coordinates. Re-measure when a glyph changes before relying on a prior raster measurement.",
      "Each hand-drawn mark carries a `data-icon` name. The Figma encoder uses it to emit one published icon component instead of anonymous path soup on every repeat, so stripping the attribute turns every occurrence into a one-off vector.",
      "`mode=\"mono\"` short-circuits before the brand routing, so the eight kinds that HAVE bespoke artwork render their monoline stand-in instead. For the other six the prop is a no-op: they were already monoline.",
      "The workspace doc and the Workspace artifact route to one drawing, and the two dashboard-shaped kinds share one icon. Fourteen kinds are not fourteen pictures.",
      "In monoline mode `app-doc` is the one mark that composites a second glyph: a sparkles badge pinned past the top-right corner at 48% size. It overflows its own box, which matters to anything that clips.",
      "A monoline mark paints from `currentColor`, so its ink is whatever `color` the parent box sets. Set it on that parent; there is no colour prop here.",
    ],
  },
  "ui/source-stamp": {
    summary:
      "A source icon inside a colored circle.",
    usage: {
      use: [
        "A source presented as the subject of a card: the Core memory ribbon, the details-view context card.",
        "Where the container itself should carry the provider's colour: the ring is that accent at strength, the interior the faintest wash of it.",
        "Sizes that have to stay live-tunable, by passing CSS lengths instead of numbers.",
      ],
      avoid: [
        "A source in a list. The ringed circle is a heavier object than a row wants; use `ui/source-glyph-brand-tile`, whose neutral plate keeps a mixed column reading as one system.",
        "A surface that already draws its own container: a tinted chip, a pill with its own face. Then you want the mark alone, `ui/source-glyph-logo-mark`.",
        "Building a hover treatment into the stamp. Hand it in as the overlay so the primitive stays free of any parent's group name.",
      ],
    },
    interaction: [
      {
        trigger: "Hover, press or focus",
        result:
          "Nothing of its own. The stamp is inert, so a wash that lights up when the reader hovers is an overlay handed in from outside and painted inside the circle.",
      },
      {
        trigger: "Whatever the overlay does",
        result:
          "It is clipped to the circle and always sits under the mark, so a wash can neither escape the ring nor cover the artwork.",
      },
    ],
    responsive: [
      "One value sets the diameter and the mark takes half of it, so the ring's air scales with the circle instead of being eaten at small sizes.",
      "The stamp never shrinks. In a tight flex row it holds its diameter and pushes its neighbours rather than squashing.",
    ],
    accessibility: {
      semantics: [
        "The whole stamp is hidden from assistive tech. It is never the accessible name. The card's own text is.",
      ],
      gaps: [
        "There is no label prop and nothing checks that a name is nearby, so a stamp on its own conveys the provider only by sight.",
        "Anything placed in the overlay is inside that hidden box, so an interactive overlay would be both unannounced and unreachable by keyboard. Keep the overlay decorative and let the surface around the stamp own the target.",
        "The ring is the accent mixed two thirds into the border colour, with no contrast check against the card behind it. A pale provider's ring can be close to invisible.",
      ],
    },
    implementation: [
      "`size`, `borderWidth` and `fill` accept CSS length strings as well as numbers, which is how the stage card feeds them its live-tunable variables. Every `var()` fallback equals the deployed 30px / 1px baseline, so first paint never shifts.",
      "`fill` is a PERCENTAGE, not a colour: it is interpolated as the mix amount of a `color-mix` against the card. A colour passed there produces no fill at all.",
      "Ring and interior are the same accent at two very different strengths: 66% into the border, 5% into the card. The strong ring is what makes the stamp read as sealed rather than tinted, and it is the whole difference between this and the brand tile's neutral plate.",
      "Everything is inline style, because the colours are per-kind `color-mix` expressions. `className` lands on the container but cannot beat them.",
      "The circle clips its children and the mark is lifted above the overlay, so a wash can never escape the ring or cover the artwork.",
      "The mark is pinned at half the container. It is not a prop, and changing it is a change to every surface that draws a stamp.",
      "The stamp owns no group hover of its own. A host that wants one passes it in as the `overlay`, which keeps the group class on the host's button and this primitive free of any coupling to it.",
    ],
  },
  "ui/source-glyph-brand-tile": {
    summary:
      "A source icon on a neutral background.",
    usage: {
      use: [
        "A source in a list, where the plate gives every provider the same footprint whatever shape its artwork is.",
        "Mixed lists especially. The plate is neutral and only the mark carries colour, so a column of different providers reads as one system rather than a wall of logos.",
      ],
      avoid: [
        "A surface that already supplies the container: inside a stamp, on a tinted chip, or in a pill drawing its own face. Use `ui/source-glyph-logo-mark`, which is the mark alone.",
        "Pinning this look in product code. Draw a source through the shared entry point and the app's current setting picks the look; reaching for this one by name fixes it to the plate for good.",
        "A source that is the subject of a card rather than an item in a list. That is `ui/source-stamp`, whose ring carries the provider's own colour.",
      ],
    },
    interaction: [
      {
        trigger: "Hover, press or focus",
        result:
          "Nothing. The tile is inert and never a tab stop; a row that lights up under the cursor is doing that on its own.",
      },
      {
        trigger: "Hover the row a tile sits in",
        result:
          "The plate holds its own grey. It sits one rung darker than the row's hover wash on purpose, which is why it stays a visible shape under the cursor and needs no outline.",
      },
      {
        trigger: "Switch the app between provider colours and one ink",
        result:
          "The mark inside changes and the plate does not. The container is neutral by design, so the setting only ever shows in the artwork.",
      },
    ],
    responsive: [
      "One number sizes everything: the plate, its corner radius, and the mark at 64% of the box. There are no breakpoints, and the tile does not shrink in a tight row.",
      "The corner is a third of the box with a 4px floor, so one silhouette survives from a 14px tile to a 36px one instead of reading as a lozenge when small and a barely-eased square when large.",
    ],
    accessibility: {
      semantics: [
        "The tile is hidden from assistive tech outright. It is decoration for text that must already name the source.",
      ],
      gaps: [
        "There is no label prop and nothing checks that a name is nearby, so a row that shows only the tile is unreadable without sight and the component will not warn you.",
        "Contrast is not enforced either. The plate is a fixed light grey, so a light provider mark such as the yellow Slides one sits at low contrast on it.",
      ],
    },
    implementation: [
      "The fill and the radius formula come from `@/lib/glyph-plate`, the one owner of the plate's face. Declare neither here nor at a call site; `npm run verify:glyph-plate` fails the build when a fourth drawing of the plate appears.",
      "The plate carries no border. A filled plate separates itself, and a hairline on top of a fill is the double outline this codebase bans elsewhere.",
      "The fill must stay on the `-weak` rung. One step lighter is three values off the row hover, and the plate dissolves under the cursor, which is exactly why it used to need that hairline.",
      "`sourcePlateRadius` is an alias of the shared owner, kept under the name this module has always used. It is not a second definition, and it must not become one.",
      "`markScale` trades plate for mark WITHOUT changing the box. Set it at both ends of a shared-element flight or the mark pops on arrival, because the flown clone scales uniformly.",
      "The mark inherits `color` from the tile, which is set to the kind's accent. Overriding `color` at a call site silently drops the provider colour for every mark that paints from `currentColor`.",
      "Fourteen kinds are not fourteen pictures: the catalog gives the workspace doc and the Workspace artifact the same accent, and both route to the same artwork.",
      "Product code goes through `SourceGlyph`, which reads the app-wide style store. Importing this renderer directly is how a surface PINS the plated style against that store, so do it only when the pin is the intent.",
      "Change the size through `size`, never a CSS transform. Both the radius formula and the mark fraction are computed from that number, and a transform scales the drawing without recomputing either.",
    ],
  },
  "ui/source-glyph-logo-mark": {
    summary:
      "A source logo without a background.",
    usage: {
      use: [
        "Inline beside text, where a plate would read as a second object on the line.",
        "Inside something that already supplies the container: a stamp, a tinted circle, a pill drawing its own face.",
        "A surface with only one provider on it, where the plate's job of equalising footprints has nothing to do.",
      ],
      avoid: [
        "A list of mixed providers on a plain surface. Give those `ui/source-glyph-brand-tile` so every source has the same footprint.",
        "A busy, tinted or low-contrast background. There is no plate to separate the mark, so legibility is entirely the host's problem.",
      ],
    },
    interaction: [
      {
        trigger: "Hover, press, focus or touch",
        result:
          "Nothing at any of them. It is bare artwork with no container, no states and no tab stop.",
      },
      {
        trigger: "Recolour the surface it sits on",
        result:
          "A brand mark holds its provider colours and a monoline mark follows the inherited text colour, so the same component can read either as fixed or as inherited depending on which kind you handed it.",
      },
    ],
    responsive: [
      "One number sizes the box and the mark is 88% of it, more than the plated tile's 64%, because there is no plate to leave room for. The box never shrinks.",
      "The mark fraction is computed from that number, so scaling the box with a CSS transform instead breaks the proportion the whole family shares.",
    ],
    accessibility: {
      semantics: [
        "Hidden from assistive tech, like the plated tile. Whatever text sits beside it is what names the source.",
      ],
      gaps: [
        "It carries no material of its own, so contrast depends entirely on the host surface and nothing checks it.",
        "The workspace doc and the Workspace artifact share one accent and one drawing, so with no plate and no label they cannot be told apart by eye.",
      ],
    },
    implementation: [
      "It is the plated tile minus the plate: same catalog accent, same mark component, a bigger mark fraction, and no fill, radius or border.",
      "`SourceGlyph` chooses between the two styles from a module-level store the design control writes, which is how the style reaches deeply nested cards without prop-drilling. Server render and first client paint both resolve to the plated tile so hydration matches; a style change flips after mount.",
      "One product surface asks for this style by name rather than through the store: the stage row's inline context mark, which pins it at 16px through `SourceGlyphIn`.",
      "The box is `aria-hidden` and always square. Sizing it with a CSS transform instead of the size prop breaks the mark fraction, which is computed from the number.",
    ],
  },

  // ── Icons & text ──────────────────────────────────────────────────────
  "ui/animated-chevron": {
    summary:
      "An arrow that rotates when a section opens or closes.",
    usage: {
      use: [
        "Any disclosure whose open state should be felt as well as seen: tree rows, accordion sections, expandable cards, dropdown and select triggers.",
        "As the shared chevron rather than a bare icon, so every disclosure in the app turns at the same speed.",
      ],
      avoid: [
        "A caret that never changes state. A decorative arrow is just an icon; this component exists for the rotation.",
        "A project folder row in the left panel. There the folder glyph itself carries the open/closed feedback. See `ui/folder-icon`.",
        "Pointing at something. A chevron here means expandable; for direction or navigation use the icon directly.",
      ],
    },
    interaction: [
      {
        trigger: "Toggle open",
        result:
          "The glyph turns on a spring to its open angle, a quarter turn for the right variant and a half turn for the down one, and back on close. One continuous rotation, never a glyph swap.",
      },
      {
        trigger: "Mount already open",
        result:
          "It paints at its open angle on the first frame. There is no spin-in on load, which is what keeps a page that restores an expanded section from animating itself awake.",
      },
      {
        trigger: "Reduced motion",
        result:
          "The rotation lands instantly. The resting angle is identical either way, so the state still reads. Only the travel goes.",
      },
    ],
    accessibility: {
      semantics: [
        "Hidden from assistive tech outright. The chevron is a picture of a state, and the control that owns it has to announce that state itself.",
      ],
      gaps: [
        "It contributes no name, no role and no state, and nothing warns a caller who forgets `aria-expanded` on the trigger. A disclosure can ship where the arrow is the only signal that anything opens.",
      ],
    },
    implementation: [
      "`initial={false}` is load-bearing. Remove it and every already-open row animates from closed on mount, which is the load-time movement this app treats as a defect.",
      "The spring is `motionTokens.snappy` from `lib/motion-tokens`, not a local literal. Retuning disclosure feel is a token edit, and it moves the rest of the app's small state changes with it.",
      "The reduced-motion branch has to live here. Motion writes the rotation inline, so a global CSS backstop cannot reach it.",
      "`size` takes a size CLASS from `lib/icon-tokens` and lands on the glyph; `className` lands on the rotating span. Passing a size through `className` resizes the box and leaves the glyph where it was.",
      "The transform origin is pinned at the span's centre rather than left to the default, so the glyph turns in place. The glyphs themselves come from the repo's icon facade, which `lucide-react` is aliased to in `tsconfig.json`. Their extents are not lucide's, so a rotation that looks off-centre is a glyph-geometry question, not a CSS one.",
    ],
    dependencies: [
      {
        name: "motion: animate, useReducedMotion",
        href: "https://motion.dev/docs/react-animation",
        role: "runs the rotation as a spring and reports the reduced-motion preference. Only the animation and the query come from the package. The spring itself is one of the app's own motion tokens.",
      },
    ],
  },
  "ui/folder-icon": {
    summary:
      "A folder icon with open and closed states.",
    usage: {
      use: [
        "Any row or breadcrumb that shows a folder or a project, in either state. The left panel's rows and the details header both use it.",
        "Where the open state should be felt. In the panel this glyph IS the disclosure feedback, which is why a folder row carries no chevron beside it.",
      ],
      avoid: [
        "A folder that never opens. This one carries the whole morph for a movement that will never run, and there is a plain static folder mark for that case.",
        "A disclosure on something that is not a folder. That is `ui/animated-chevron`.",
        "An arbitrary pixel size. The size is a tier on the shared icon scale, not a free number, and the scale is what keeps a folder the same weight as the glyphs beside it.",
      ],
    },
    responsive: [
      "One size axis and six tiers. Sidebar rows paint 18px, the details-header breadcrumb 14px, and an instance that passes nothing gets 16px so it matches its sibling nav icons.",
      "The glyph never shrinks with its row and never wraps. The label beside it gives way first.",
      "At the 24px tier the 24-unit drawing renders one to one, so the strokes are exactly 2px; every smaller tier scales the whole mark, strokes included.",
    ],
    interaction: [
      {
        trigger: "Open the folder",
        result:
          "The closed outline crossfades away, a stroked back wall fades in behind, and the flap springs from its shut shape to its open one. The shape change and the reveal run on separate curves, so the flap is already moving while it fades.",
      },
      {
        trigger: "Mount already open",
        result: "It paints settled on the first frame. Nothing morphs on load.",
      },
      {
        trigger: "Reduced motion",
        result: "The flap's shape change lands instantly. The resting geometry is identical, so only the travel goes.",
      },
    ],
    accessibility: {
      semantics: [
        "Hidden from assistive tech, always. It has no handlers and no focus. It is a glyph inside a control, never the control, and the row around it owns the name and the expanded state.",
      ],
      gaps: [
        "It contributes no name, no role and no state. A row that draws an open folder and forgets to declare that it is expanded ships a disclosure whose only signal is a picture.",
        "The open and closed marks differ by shape rather than only by colour, which is what keeps them apart at a glance. At the 12px tier, though, the difference between a shut flap and an open one is a few pixels of angle.",
      ],
    },
    implementation: [
      "The size lands as an INLINE width and height, not a Tailwind class. The shadcn sidebar menu button pins child svgs with a descendant selector that out-specifies the icon's own size class and froze this glyph at 16px; an inline style is the one mechanism that beats a non-important selector, so the prop is honoured everywhere.",
      "`data-icon` carries two DIFFERENT names, Folder and FolderOpen, because the two states render genuinely different path sets and the Figma conversion keys its published icon components on the name. It is not a state flag to filter on.",
      "The folder owner authors closed and open geometry on one 24-unit grid with a 2-unit stroke. Its static and animated consumers import the same closed outline; the open state crossfades the back wall and morphs the flap.",
      "The static export in the same file shares the same outline constant, so the closed silhouette cannot drift between the animated folder and the static one. It sizes by ATTRIBUTE rather than inline style, which is the weakest source, so a caller's class or stylesheet still wins there.",
      "Under reduced motion the flap's path is the OPEN shape whichever state the folder is in. It is invisible only because the opacity gate still holds, so anything that changes that gate exposes an opened flap on a closed folder.",
      "Every path carries `initial={false}`. Remove it and every already-open folder animates from closed on mount, which is the load-time movement this app treats as a defect.",
      "Both fills and both strokes are `currentColor`, and the class merges after the default text colour, so one text class at the call site recolours the entire glyph, and a nav row hands it the selected row's foreground for free.",
    ],
    dependencies: [
      {
        name: "motion: motion.path, useReducedMotion",
        href: "https://motion.dev/docs/react-animation",
        role: "animates the path data and the opacities and reports the reduced-motion preference. The crossfade and the spring are the app's own motion tokens, and the four path shapes and the reduced-motion branch are this repo's.",
      },
    ],
  },
  "ui/truncated-title": {
    summary:
      "A title that reveals its full text when it does not fit.",
    usage: {
      use: [
        "A name in a column whose width the reader controls or the layout squeezes: left-panel project rows, chat session rows, the navigation tree.",
        "Anywhere a clipped name would otherwise be unreadable with no way to see the rest of it.",
      ],
      avoid: [
        "A label you always want a tooltip on. This one appears only when the text is clipped; for an unconditional label use `ui/tooltip` directly.",
        "Text that wraps. The measurement is horizontal only, so a two-line title never reports as clipped and never gets a tooltip.",
        "A chat session row's title. That has a wrapper, `left-panel/sidebar-session-meta`, which pins the register so chat rows and folder rows cannot drift apart.",
      ],
    },
    placement: [
      "When the tooltip does appear it opens above the title and aligns to its leading edge, so the full name starts where the clipped one started.",
    ],
    responsive: [
      "It measures itself and re-measures on resize, watching both its own box and its parent's. Dragging the left panel narrower turns the tooltip on mid-drag; widening it turns the tooltip back off.",
      "It only clips if the caller's classes make it clip. Without a truncate rule and a bounded parent the text simply overflows, and the component correctly reports that it fits.",
    ],
    interaction: [
      {
        trigger: "Hover a title that fits",
        result:
          "Nothing, and nothing could: the component returned a bare span, so there is no trigger in the subtree to hover.",
      },
      {
        trigger: "Rename the title",
        result:
          "It re-measures. The measurement is keyed to the text, so a rename that changes the width flips the tooltip on or off without the caller doing anything.",
      },
    ],
    accessibility: {
      semantics: [
        "The span always contains the WHOLE title. The clipping is a CSS overflow, not a shortened string, so a screen reader reads the full name whether or not the tooltip exists.",
      ],
      gaps: [
        "Focus cannot reach it. When the title is clipped the trigger is the caller's own span, and nothing adds a tab stop, so the tooltip is a pointer-only affordance.",
        "There is no native fallback either: the `title` prop is consumed as the visible text rather than forwarded as the HTML `title` attribute, so a keyboard or touch reader gets no second route to the full name.",
      ],
    },
    implementation: [
      "Whether a tooltip exists is decided by a measurement in a layout effect, not by a prop, and nothing threads an open state out. That is why the specimens drive it with the cell's width. It cannot be pinned open.",
      "The comparison allows one pixel of slack, so sub-pixel rounding does not switch a tooltip on for a title that visibly fits.",
      "A ResizeObserver watches the span AND its parent. A truncating child's own box often does not change when the column around it does, so watching only the span misses the case this component exists for.",
      "The tooltip comes through the app's `@/components/ui/tooltip` wrapper, and the one provider in the root layout runs with no open delay, so the full name appears as soon as the pointer lands.",
    ],
    dependencies: [
      {
        name: "radix-ui: Tooltip",
        href: "https://www.radix-ui.com/primitives/docs/components/tooltip",
        role: "reached through `@/components/ui/tooltip`: it supplies the portal, the positioning and the dismissal. The truncation measurement, and the decision to build a tooltip at all, are this repo's.",
      },
    ],
  },
}
