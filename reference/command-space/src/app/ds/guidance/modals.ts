// Guidance for the `modals` group — Modals, 20 components.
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
// THE SHELL IS DOCUMENTED ONCE, ON `ui/action-modal`. The scrim, the portal,
// Escape, the Tab trap, the body-scroll lock, the initial focus and the focus
// restore all belong to that page. Nothing below re-explains them. What an
// entry here owns is the decision the modal asks for, what happens on confirm,
// and what happens on dismiss. `modals/workspace-search-modal` is the one
// exception, and it says so itself: it is not that shell.

import type { DsComponentGuidance } from "../ds-guidance"

export const DS_GUIDANCE_MODALS: Record<string, DsComponentGuidance> = {
  "modals/settings-account-section": { summary: "Your account details and sign-in options." },
  // ── Project & workspace ───────────────────────────────────────────────
  "modals/new-project-modal": {
    summary: "Create a project and choose its location, goals, and members.",
    usage: {
      use: ["Creating a project from Home, a parent folder or the sidebar.", "Opening with the current parent folder already selected."],
      avoid: ["Editing an existing project; use `modals/edit-project-modal`.", "Selecting an atomic project as a parent folder."],
    },
    responsive: ["The dialog body scrolls between its header and footer. Folder names truncate within the nested list, and member rows keep role and remove controls visible."],
    interaction: [
      { trigger: "Change location", result: "Location starts with the current folder or workspace on one line. Change reveals the searchable folder selector; choosing a location collapses it again." },
      { trigger: "Add a member or change a role", result: "The creator and invited members sit below search. Invited rows use the shared design-system Member or Admin menu; both roles persist with the project." },
      { trigger: "Create project", result: "A valid name and permitted destination create the project, then a confirmation names its destination before the dialog closes." },
    ],
    accessibility: {
      keyboard: [{ keys: "Tab / Shift+Tab", result: "Moves through name, goals, available parent folders, member controls and footer actions." }],
      focus: ["The project name receives initial focus."],
      semantics: ["Parent options expose their selected state. Member role and remove controls identify the member they affect."],
    },
    implementation: [
      "The shared destination owner validates the chosen parent on submit. Folder classification follows the canonical project browser.",
      "The form resets on each open. Lifecycle defaults are assigned by the model without creation controls for status, phase or stage names.",
      "CreationMemberRoleMenu is shared with workspace creation. Project Admins persist as owner relationships and Members as member relationships; the original creator identity stays unchanged.",
    ],
  },
  "modals/edit-project-modal": {
  summary: "Edit a project’s name, summary and layout.",
  usage: {
    use: [
      "Change the current project’s metadata and supported layout settings."
    ]
  },
  interaction: [
    {
      trigger: "Save",
      result: "The shared update action commits the edited fields. A failed save keeps the draft."
    },
    {
      trigger: "Cancel",
      result: "The project keeps its existing values."
    }
  ],
  implementation: [
    "Use the live EditProjectModal from project actions. Stage configuration follows the project-kind layout flow; the unused Add stage modal is retired."
  ]
},
  "modals/archive-project-modal": {
    summary:
      "Confirm which project to archive.",
    usage: {
      use: [
        "The Archive verb on a project's row menu or its details actions.",
        "Telling the reader what disappears before it does, without asking them to justify themselves.",
      ],
      avoid: [
        "A step that needs a real guard. Archive submits on the first click, with no destructive styling and no typed confirmation. For something irreversible, `ui/action-modal` carries a destructive footer.",
        "Relocating a project rather than removing it. That is `modals/move-project-modal`, mounted beside this one on the same folder menu.",
      ],
    },
    responsive: [
      "A long project name wraps inside the description's 38rem cap rather than widening the card; the card itself stops at `max-w-lg`.",
      "The info panel is a flex row with a fixed icon plate and a `min-w-0` text column, so the copy reflows and the plate never squashes.",
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab / Shift+Tab", result: "Cycles Cancel and Archive. The body holds nothing focusable." },
      ],
      focus: [
        "The safe button is the one you land on: nothing in the body asks for focus, so Cancel is first.",
      ],
      semantics: [
        "The dialog is labelled by its title and described by the sentence naming the project, so both are read on open.",
        "The info panel is ordinary text inside the dialog body. It is not an alert and is not announced separately; it is read in order.",
      ],
      gaps: [
        "Archive carries no destructive variant, so nothing in the styling or the semantics distinguishes it from an ordinary submit. The only warning is the prose.",
        "The dialog closes the instant its callback returns, whether or not the archive happened. Its one caller refuses to archive a protected seed project, and the reader sees exactly the same close either way.",
        "There is no success confirmation. Compare `modals/new-project-modal`, which holds itself open to say the thing worked.",
      ],
    },
    implementation: [
      "Prop-driven end to end: one generated form id, no state. Only `project.name` is read, and only for the description sentence.",
      "\"Archive\" is a word this component does not implement. Its caller wires the callback to the nav context's project delete, which writes a tombstone into the local project records so a seed or bundled project stays gone across reloads. This is a persisted removal, not a flag on the project.",
      "The bordered info panel takes `--radius-xl` minus one `--spacing` step so its corner sits concentrically inside the card's. Hard-coding a radius here is what breaks that.",
    ],
  },
  "modals/move-project-modal": {
  summary: "Move a project into another folder in this workspace.",
  usage: {
    use: [
      "Change a project or folder parent without moving its chats and artifacts separately."
    ]
  },
  interaction: [
    {
      trigger: "Search",
      result: "The folder tree filters by name and path."
    },
    {
      trigger: "Choose a destination",
      result: "Move becomes available when the parent changes."
    },
    {
      trigger: "Cancel or Escape",
      result: "The dialog closes without changing the project."
    }
  ],
  responsive: [
    "The body scrolls on short screens. The footer remains reachable."
  ],
  implementation: [
    "ProjectParentPicker owns valid destinations; the project and its descendants cannot be selected. A failed save keeps the dialog open."
  ]
},
  "modals/workspace-search-modal": {
    summary:
      "Search projects, chats, and artifacts with ⌘K.",
    usage: {
      use: [
        "Getting somewhere. Every row is a place: an area, a project, a chat or an artifact. Choosing one navigates.",
        "The one search surface for the area the reader is in, reached by ⌘K or by the Mac app's Search menu item.",
      ],
      avoid: [
        "Looking for something in another area. The catalog is built from the area you are standing in, so a project filed elsewhere will not appear. Switch areas first.",
        "Treating it as a command palette. There are no verbs in this list; an action belongs on the surface that owns the thing, the way Add lives on a stage card.",
        "Narrowing a list that is already on screen. This leaves the page rather than filtering it, so a view that needs paring down needs its own filter.",
      ],
    },
    placement: [
      "Centred on the WINDOW, not on the content canvas, so the panel holds still while the left panel collapses or the right panel opens.",
      "Vertically it sits above the midline in a short window and settles toward its configured top in a tall one.",
    ],
    responsive: [
      "Both dimensions are a `min()` against the window: width against `100vw - 48px`, height against the space left below the optical top. The settings can only ever make the panel smaller, never wider than the window.",
      "The field is pinned above a scrolling result list, and the list is capped at 18 rows however large the area is, so the panel's height is a setting rather than a consequence of the data.",
      "Row height and field height come from the search-box settings, not from a breakpoint. A coarse pointer gets whatever those say.",
    ],
    interaction: [
      {
        trigger: "⌘K / Ctrl-K",
        result:
          "Opens the panel from anywhere in the app, unless the caret is already in a text field, or another blocking overlay is up. Both guards live behind the same app command the Mac File menu fires, so the menu item cannot get a different answer.",
      },
      {
        trigger: "Type",
        result:
          "Filters the whole area on every keystroke, with no debounce and no network. Ranking is by where the match landed: a title that starts with the query, then a title that contains it, then the subtitle, then the keyword blob, which for an artifact includes its document text. The matched run is bolded inside the row.",
      },
      {
        trigger: "Arrow Up / Arrow Down",
        result:
          "Moves the highlight and scrolls it into view. Focus never leaves the field, so you can keep typing after moving.",
      },
      {
        trigger: "Hover a row",
        result:
          "Makes it the active row. The pointer and the keyboard share one highlight rather than each having their own.",
      },
      {
        trigger: "⌘1–9 / Ctrl 1–9",
        result:
          "Opens the Nth row outright, without moving the highlight there first. Nothing on screen advertises this.",
      },
      {
        trigger: "Choose a row",
        result:
          "Navigates and closes. The row is pushed into Recent, which is the group the panel opens on next time.",
      },
      {
        trigger: "Close and reopen",
        result:
          "The query and the highlight are cleared on close, so the panel always opens on the suggestions rather than on your last search.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "⌘K / Ctrl-K", result: "Opens. Ignored while the caret is in an input, textarea, select or contenteditable, and while another blocking overlay is open." },
        { keys: "Arrow Down / Arrow Up", result: "Moves the highlighted option. Focus stays in the field throughout." },
        { keys: "Enter", result: "Opens the highlighted option." },
        { keys: "⌘1–9 / Ctrl 1–9", result: "Opens the first through ninth row directly." },
      ],
      focus: [
        "The field takes focus in a layout effect, so it is focused before the panel paints rather than a tick after.",
        "The highlight is driven by `aria-activedescendant`, so arrowing through results never moves focus off the field.",
        "Focus returns to whatever held it before the panel opened, without scrolling the page behind.",
      ],
      semantics: [
        "The panel is `role=\"dialog\" aria-modal=\"true\"` labelled \"Workspace search\".",
        "The field is a `role=\"combobox\"` labelled \"Search workspace\", tied to the list by `aria-controls` and to the highlighted row by `aria-activedescendant`.",
        "The list is a `role=\"listbox\"` labelled \"Search results\", each group is a `role=\"group\"` carrying its own heading text as a label, and each row is a `role=\"option\"` with `aria-selected`.",
        "The empty line is `role=\"status\"` and says which it is: \"No results for …\" when there is a query, \"No suggestions yet\" when there is not.",
      ],
      gaps: [
        "`aria-expanded` is hard-coded to true, including when the list is empty and the panel is showing its no-results line. A listener is told a populated popup is open when there is nothing in it.",
        "Each row is also a real button, so the options are in the tab order as well as being reachable by `aria-activedescendant`. The ARIA combobox pattern expects one route, and a reader who tabs instead of arrowing gets a second, silent one.",
        "The ⌘1–9 shortcuts are announced nowhere and drawn nowhere. They exist only for a reader who already knows.",
        "Nothing announces the result count changing as you type. The only live region is the empty state, so a search that goes from twelve matches to two says nothing.",
      ],
    },
    implementation: [
      "This is NOT `ActionModal`, unlike every other modal in this surface. The scrim, the positioner, the Escape handler, the Tab trap, the body-scroll lock, the document inerting and the focus restore are all hand-written in this file.",
      "`--canvas-left`, `--canvas-right` and `--right-panel-inset` are deliberately NOT read when placing the panel. All three used to be, twice each, once in the positioner and once in the width. The panel spans the window, and the `canvas-insets-*` pair is what keeps that true.",
      "There is no portal either. The root is `className=\"contents\"` with `fixed` children, so it has no box of its own, and the `fixed` children therefore resolve against the nearest transformed ancestor or the viewport. It exists as the selector the overlay isolation inerts the rest of the document against, and it registers as a canvas-inset host, which `display: contents` can be because custom-property inheritance walks the element tree, not the box tree.",
      "The ⌘K listener and the `open-search` app command are both registered here rather than by the shell. That is what keeps the web shortcut and the native Mac menu item one implementation behind one overlay guard, and why two mounted copies would both claim the command.",
      "The catalog memo runs even while the panel is closed: `if (!open) return null` sits after every hook. It walks every project in the area, decorates a deck per project and flattens each artifact's document blocks into searchable text. The expensive thing is a re-catalog, not a render.",
      "Artifact rows read through `applyOverride` and the component subscribes to the artifact store's version, so an edited title is findable without a reload.",
      "The highlight is stored as `{ key, index }` where the key is the joined row ids. When the result set changes the key stops matching and the index falls back to 0. That is how the highlight returns to the top on each keystroke, with no effect involved.",
      "Row height is passed to `Cell` as its size string, read from the settings. Only the 44 step is authored in Figma, so a tuned row lands off the ladder and the export keeps its own drawing rather than instancing a master it does not match.",
      "No third-party package is imported here. The dialog behaviour, the trap and the ranking are all local.",
    ],
  },

  // ── Create & share ────────────────────────────────────────────────────
  "modals/create-modal": {
    summary:
      "Add an artifact by pasting a link.",
    usage: {
      use: [
        "Bringing an existing doc, sheet, deck, design or dashboard into a project.",
        "Opened from a specific stage card's Add button, where that stage becomes the destination until detection has something better to say.",
        "As the honest answer to \"I do not have a link yet\": the agent rows turn an empty form into a conversation.",
      ],
      avoid: [
        "A blank-canvas artifact form. There is no title, type or body field: the link is the input and everything else is derived. For work that does not exist yet, use the agent rows here.",
        "Mounting it ahead of time so it is ready. A valid Drive link fires a real network fetch shortly after typing stops; mount it when the reader picks Add.",
        "Stage configuration belongs to the project-kind layout flow.",
      ],
    },
    placement: [
      "The detection result row is where the placement flight starts. The new card flies from the line the reader was reading to where it lands on the board, so moving that row moves the start of the flight.",
    ],
    responsive: [
      "The card stops at `max-w-lg`; the stage chips wrap to as many rows as the project has stages, and the body scrolls inside the card between the fixed header and footer.",
      "Each agent row truncates its label and its detail on one line apiece, so a narrow card loses text rather than height.",
    ],
    interaction: [
      {
        trigger: "Type anything in Link",
        result:
          "The link is parsed on every keystroke, structurally and with no network. A non-empty value that does not parse turns the field invalid and prints one line under it.",
      },
      {
        trigger: "A Drive link settles",
        result:
          "400ms later the real title is fetched. The result row shows a spinner and \"Reading link…\", and the submit button reads \"Detecting…\" until it resolves. A lookup that fails falls back to a title derived from the URL rather than blocking the import.",
      },
      {
        trigger: "A link parses",
        result:
          "The stage-chip primer and the agent rows are replaced by the detection row and a stage picker. The recommendation stays on screen after you override it, and says which stage you chose instead.",
      },
      {
        trigger: "Pick an agent row",
        result:
          "The dialog closes and a fresh chat opens under this project with the ritual's opening ask already typed in the composer. It is never sent for you.",
      },
      {
        trigger: "Submit with the pointer versus the keyboard",
        result:
          "The placement flight only plays for a pointer submit. A keyboard submit adds the artifact with no animation, because the eye that would follow the card is not on it.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab / Shift+Tab", result: "Cycles the field, the agent rows or the stage picker, and the footer." },
        { keys: "Any key, on the stage picker", result: "The platform's own select behaviour. This is a native `<select>`, not a custom listbox, so keyboard and coarse-pointer users get the OS picker." },
      ],
      focus: [
        "The Link field takes focus on open; there is nothing to read first.",
        "The agent rows are buttons with their own focus ring, so the no-link path is fully reachable from the keyboard.",
      ],
      semantics: [
        "The detection row is `role=\"status\" aria-live=\"polite\"` and carries `aria-busy` while the title resolves, so the reading of the link is announced rather than only spun at.",
        "The invalid-link line and the import error are both joined to the field through `aria-describedby`; the error block is additionally `role=\"alert\"`.",
        "The detected-type plate is `aria-hidden`. The type is announced through the text beside it, not twice.",
      ],
      gaps: [
        "Two live regions are on screen at the same time once a link resolves (the detection row and the recommendation panel), so a screen reader can hear the placement narrated twice.",
        "Nothing announces the submit label changing from Add to \"Detecting…\" to \"Adding…\". A keyboard user finds out the link is still being read by pressing a dead button.",
        "The agent rows are a list under a visible heading that is not programmatically tied to them, so the group has no accessible name of its own.",
      ],
    },
    implementation: [
      "The typed URL is local state with no prop seam, and every state past rest is derived from it. There is no `initialUrl`, which is why the /ds section documents six unreachable cells rather than faking them.",
      "`stages` must arrive with Core memory already filtered out; the caller in `project-workspace.tsx` does it. `stageId` and `stageLabel` are only fallbacks for `effectiveStageId`, so passing them preselects nothing visible until a link parses.",
      "`onCreated` hands back the detection row's measured rect for the placement flight, and it is called only when the submit came from a pointer.",
      "Two different detectors, on purpose: `parseArtifactLink` is structural and dependency-free, safe on every keystroke; the title fetch through `activeSource()` and the placement detection are the expensive halves and run debounced or memoised.",
      "The title lookup guards staleness twice, with a `cancelled` flag in the effect cleanup and a `docId`-keyed match on the result, so a fast retype cannot land the previous document's title.",
      "The submit reuses the snapshot the title lookup already fetched, so importing does not fetch the same document a second time.",
      "The result row's ref is dereferenced without a null check inside submit. That holds only because the row renders whenever a link parses, which is the same condition that enables submit. Gate the row on anything narrower (\"only once the title resolved\") and submit becomes a null dereference.",
      "The form resets 250ms after close, not on the open edge, so the fields do not visibly empty while the card is still animating out.",
      "Google affordances key off the Drive reference, not the Docs kind: a Sheet carries one too. A detected category still beats the file format, and \"document\" is the fallback that defers to the editor family.",
    ],
  },
  "modals/share-modal": {
    summary:
      "Invite people and manage access to a project.",
    usage: {
      use: [
        "A Share action on a space header, showing that space's real roster.",
        "Deciding between invite-only and anyone-with-the-link, which is the one question the footer asks.",
      ],
      avoid: [
        "Recording a real membership change. Every edit here lives only as long as the dialog is mounted, so treat this as the flow, not the record.",
        "Rebuilding any part of the body. The composer, the list and the link row are `project-details/access-controls`, and a change belongs there.",
      ],
    },
    interaction: [
      {
        trigger: "Type a name or email and press Invite",
        result:
          "A row appears at the end of the list with whichever role the composer's picker was showing. Someone already on the list is skipped, matched without case on id or email, so a repeat invite does not produce a second row or a duplicate key.",
      },
      {
        trigger: "Press the footer link button once, then again",
        result:
          "The first press turns link access on and the label changes from Enable link to Copy link. The second copies the URL and the button reads Link copied for about two seconds before going back.",
      },
      {
        trigger: "Turn link access on",
        result:
          "A role picker springs in beside the sentence, which changes from \"Only people invited can open this project\" to \"Anyone with the link can open this project\".",
      },
      {
        trigger: "Hover or focus a person's avatar",
        result: "Their profile card opens, the same card the rest of the app shows for that person.",
      },
      {
        trigger: "Close and reopen without navigating away",
        result:
          "The invites and role changes are still there. The list only re-seeds when the roster it was given changes identity, which in practice means switching to another project.",
      },
    ],
    responsive: [
      "The card stops at `max-w-lg` and caps at the viewport less 2rem (4rem from `sm`), so a long roster scrolls in the body between the fixed header and the fixed footer.",
      "The invite composer wraps inside its own shell: below roughly 10rem of field the role menu and Invite drop to a second line rather than squeezing the input.",
      "Each person's row truncates the name and the email on one line apiece, so a narrow card loses text instead of height. The footer wraps too: the copy button and Done stack rather than overflow.",
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab / Shift+Tab", result: "Walks the invite field, its role menu, Invite, then each person's avatar and role menu, then the link-access menu, then the footer." },
        { keys: "Enter, in the invite field", result: "Adds the person. The composer is its own `<form>`, so this never reaches the dialog's own submit." },
      ],
      focus: [
        "Nothing in the body asks for focus, so the invite field is where you land: the thing the dialog is for.",
        "The composer draws one ring on `focus-within`, so the field, the role menu and Invite read as a single control rather than three boxes.",
        "Each avatar is focusable in its own right, so the profile card is reachable without a pointer.",
      ],
      semantics: [
        "The people list is a real `<ul>`, one row per person, and the owner's role is plain text rather than a disabled menu.",
        "The invite field's name is an `sr-only` label, \"Add members by name or email\". The placeholder is not the name.",
        "Each avatar is `role=\"button\"` with an accessible name of \"{name} profile\".",
      ],
      gaps: [
        "The role menu trigger's only text is \"Can edit\" or \"Can view\". In a list of forty rows a screen reader hears forty identically named buttons with no person attached.",
        "Adding, removing or re-roling someone changes the list silently. There is no live region anywhere in this dialog.",
        "\"People with access\" is a styled paragraph, not a heading, and is not tied to the list, so the roster has no accessible name.",
        "Nothing validates the invite field. Any string becomes a person, and the displayed name is derived from the text before the @.",
      ],
    },
    implementation: [
      "This file owns a title, a description and one eyebrow paragraph. Everything else is `access-controls`: the composer, the list, the link row and the copy button, all driven by one `useAccessState`.",
      "`toAccessMembers` prepends a fixed owner row built from `currentUser` and splits the rest deterministically between edit and view. Passing the current user in `members` renders them twice.",
      "The seed is memoised on `members`, and the hook re-seeds only when that identity changes. Building the array inline at the call site would wipe every local edit on each render of the parent.",
      "The role and link dropdowns render into a portal marked `data-action-modal-portal`; that attribute is how `ActionModal` finds them when it collects the focus roots for its Tab trap. A new portalled control inside any modal has to carry it.",
      "The copy handler writes through `navigator.clipboard` and swallows the rejection, so a blocked clipboard still shows \"Link copied\".",
      "A second dialog wrapping the same body under a different title is how this drifts. It has happened once already and was deleted; keep any fix in `access-controls`, so there is nothing to land twice.",
    ],
    dependencies: [
      {
        name: "radix-ui: DropdownMenu",
        href: "https://www.radix-ui.com/primitives/docs/components/dropdown-menu",
        role: "reaches this dialog through `access-controls`: the per-person role menu and the link-access menu. Only the menu, its portal and its item semantics come from the package. The trap that keeps the portalled content inside the modal is this repo's.",
      },
      {
        name: "motion: AnimatePresence",
        href: "https://motion.dev/docs/react-animate-presence",
        role: "also through `access-controls`: crossfades the copy button's icon and label between Enable link, Copy link and Link copied, and springs the link role picker in. Its reduced-motion hook pins both.",
      },
    ],
  },
  "modals/source-connect-modal": {
    summary:
      "Connect a source to a project’s shared context.",
    usage: {
      use: [
        "Clicking an unreferenced source card in a project's core-memory stage, and the same cards on an area's core-memory view.",
        "Editing or removing a reference that already exists. The dialog retitles itself, seeds the field and grows a Remove action.",
      ],
      avoid: [
        "Anything that claims a live integration. This saves a string; it does not authenticate, sync or read the source. For a flow that genuinely fetches from a link, `modals/create-modal` is the one that does.",
        "Inventing a fifth source type at a call site. The glyph, the label, the placeholder, the hint and whether a URL is required all follow from the source type, and a new type has to be described here first.",
        "Filing a document into a project. A reference is background knowledge for the memory stage; a work product is an artifact, and that is `modals/create-modal`.",
      ],
    },
    interaction: [
      {
        trigger: "Open on a source that already has a reference",
        result:
          "The whole dialog changes job. The title becomes Edit reference, the field arrives holding the saved value, Save is already enabled, and a red Remove reference appears at the far left of the footer. The connector's own status decides all of it. There is no mode to pass.",
      },
      {
        trigger: "Type something that is not a URL",
        result:
          "The field turns invalid and one line appears under it. Only the canonical doc requires a URL; a Chat space or a meeting series accepts a plain name, and validating those would be wrong.",
      },
      {
        trigger: "Remove reference",
        result: "Removes and closes on the first press. There is no second confirmation and no undo in this dialog.",
      },
    ],
    responsive: [
      "The card stops at `max-w-lg`. The identity row is a fixed 40px plate beside a `min-w-0` column, so a long source title and blurb truncate on one line each rather than widening the card or squashing the plate.",
    ],
    accessibility: {
      keyboard: [
        { keys: "Enter, in the field", result: "Saves, the same as Save reference." },
        { keys: "Tab / Shift+Tab", result: "Cycles the reference field and the footer actions." },
      ],
      focus: [
        "The field takes focus on open. In the edit branch the saved value lands one tick later and nothing selects it, so replacing a link means clearing it first.",
      ],
      semantics: [
        "The field has no visible label. Its name is an `aria-label` chosen by source type, which is why the announced name matches the placeholder's wording.",
        "An invalid value sets `aria-invalid` and points `aria-describedby` at the error line; with no error, the same attribute points at the type's hint when there is one. One or the other, never both.",
        "The identity plate is `aria-hidden`. The source's name and blurb are read as the text beside it, not twice.",
      ],
      gaps: [
        "The error line is not a live region. It appears as you type and is only heard if the field is read again.",
        "Remove reference is destructive, unconfirmed, and marked as such only by its colour. Nothing in the semantics distinguishes it from Cancel.",
        "Nothing says why Save reference is disabled on an empty field.",
        "The field id is a literal string. Only one of these is opened at a time today, but two mounted at once would collide.",
      ],
    },
    implementation: [
      "`CONNECTOR_ICON` and `RESOURCE_COPY` are the two tables that make this component prop-complete. A new connector type must be added to both. A missing icon entry is an undefined component, not a fallback.",
      "The seed runs in a zero-delay timeout keyed on `open` and `connector`, so the Edit branch paints an empty field for one tick. A capture of frame 1 photographs Add's empty state on an Edit dialog.",
      "The `return null` for a null connector sits after the hooks, so hook order is safe; the result is no dialog at all rather than an empty one.",
      "Validation is `new URL()` plus an http/https protocol test, and only for the two types that set `requiresUrl`. Nothing checks that the link points at the product it claims to.",
      "Save hands the trimmed string to the caller and closes immediately. This component performs no write and cannot fail; the memory stage that opened it owns the record.",
      "The identity plate's fill is an inline `backgroundColor` reading `--sidebar-accent`, not a class, so a Tailwind-only sweep will not find it.",
      "Meeting notes is the one type carrying a hint, and it exists to say the reference should be the whole recurring series. Dropping the hint drops the only instruction the flow gives.",
    ],
  },
  "modals/rename-session-modal": {
    summary:
      "Give a chat a name that is easy to find.",
    usage: {
      use: [
        "Renaming a chat session from its row menu in the left panel.",
        "Any other one-field rename: the heading, the sentence under it and the placeholder are all overridable, so a second object can wear this dialog instead of getting a file of its own.",
      ],
      avoid: [
        "Changing anything besides the name. A project's name lives with its status, phase, stage labels and roster in `modals/edit-project-modal`.",
        "Naming something that does not exist yet. A new chat is started from the composer, and a new project by `modals/new-project-modal`.",
      ],
    },
    interaction: [
      {
        trigger: "Open",
        result:
          "The field arrives pre-filled with the name the row shows right now, and Save is already disabled, because nothing differs yet. Nothing selects the text for you, so replacing the name means clearing it first.",
      },
      {
        trigger: "Edit the name, then type it back",
        result:
          "Save disables again. The gate is a comparison against the name the dialog opened on, not a dirty flag, and the comparison is on the trimmed value, so adding a trailing space is not a change.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Enter, in the field", result: "Saves, the same as pressing Save. The one field makes this a form the browser submits implicitly." },
        { keys: "Tab / Shift+Tab", result: "Cycles the field, Cancel and Save." },
      ],
      focus: [
        "The field takes focus on open, so the dialog is ready to type into.",
        "The caret arrives before the text does: the seed lands one tick after the card mounts, so for that tick the field holds whatever it held last time.",
      ],
      semantics: [
        "The dialog is labelled by its title and described by the sentence under it, so both are read on open.",
        "The label is tied to the field by a fixed id string rather than a generated one. The pairing only holds while a single copy of this dialog is mounted.",
      ],
      gaps: [
        "Nothing says why Save is disabled. An unchanged name and an empty field produce the same dead button with the same silence.",
        "Two of these mounted at once point both labels at the first field, and a screen reader then announces the second one by the first one's label. The one product caller mounts the dialog lazily, per row, so this is latent rather than live.",
        "Nothing announces that the rename happened. The dialog simply closes.",
      ],
    },
    implementation: [
      "The seed is a zero-delay `window.setTimeout` inside an effect keyed on `open` and `currentTitle`, so the value lands one tick after mount. Anything that reads frame 1, a capture or a test, sees the previous name.",
      "`canSave` compares the trimmed field against `currentTitle`, the same prop the seed reads. That is why no prop change can enable Save on its own: moving the prop moves the baseline with it.",
      "The copy is three optional props defaulting to the chat wording. This is a generic one-field rename wearing chat copy. A folder or artifact rename should pass its own strings, not fork the file.",
      "The submit button lives in the shell's footer, outside the `<form>`, joined to it by a `form` attribute against a `useId` value. The field's id is the literal `rename-session-title`: one generated, one not, in the same 85-line file.",
      "There is no overlay code here and no third-party package in this file: the shell is `ui/action-modal`.",
    ],
  },
  "modals/edit-summary-modal": {
    summary:
      "Edit a project’s summary and current phase.",
    usage: {
      use: [
        "Rewriting what a project says about itself, from the edit control on its details page's Summary section.",
        "Moving a project along the lifecycle rail. This sets the marker's POSITION and nothing else.",
        "Dropping an override: clear the field, or press Restore generated, and saving hands the paragraph back to the generator.",
      ],
      avoid: [
        "Name, status, team or stage labels. Those are `modals/edit-project-modal`; this dialog is the Summary section with a pencil on it and its scope is what that section shows.",
        "Ticking a phase done. Each phase's own empty/started/complete state is derived from its artifacts and corrected on that phase's node in the timeline, which is exactly what the field's hint says.",
        "Adding a seventh phase. A project already sitting off the spine keeps its own value at the head of the list, but the six phases are the product's, not this form's.",
      ],
    },
    interaction: [
      {
        trigger: "Open on a project whose paragraph is an override",
        result:
          "A ghost Restore generated leads the footer from the far left. It is absent when the paragraph already is the generated sentence, because then there is nothing to restore.",
      },
      {
        trigger: "Press Restore generated",
        result:
          "The generated sentence is written into the field and nothing is committed. Save is still what commits, so the gesture stays reversible, and the control disappears the moment the field matches, including if you retype the sentence by hand.",
      },
      {
        trigger: "Edit something, then put it back",
        result:
          "Save disables again. The gate compares the trimmed paragraph and the chosen phase against the values the dialog opened with, not a dirty flag, so undoing your own edit really does undo it.",
      },
      {
        trigger: "Open on a project sitting off the six-phase spine",
        result:
          "That value keeps a seat at the head of the select rather than being silently rewritten to the first phase by a list that could not show it.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab / Shift+Tab", result: "Walks the paragraph, the phase select, Restore generated when it is showing, then Cancel and Save changes." },
        { keys: "Any key, on the phase select", result: "The platform's own select behaviour. This is a native `<select>`, so the OS picker and its keyboard handling are intact." },
      ],
      focus: [
        "The paragraph takes focus on open, but the seeded text lands one tick later, so for that tick the field holds whatever it held last time.",
        "Restore generated appears and disappears with the override, so a tab stop can vanish from under a keyboard user the instant they retype the generated sentence.",
      ],
      semantics: [
        "Both controls are labelled through the shared modal field's `<label htmlFor>` pairing, so each has a real name.",
        "The dialog is labelled by its title and described by a sentence naming the project, so both are read on open.",
      ],
      gaps: [
        "Neither hint is announced. The shared modal field renders a hint as a sibling span with no `aria-describedby`, so \"A sentence or two\" and the sentence explaining where a phase's own status is set are visible only to people who can see them. The second of those is the form's only explanation of its own scope.",
        "Nothing says why Save changes is disabled. An unchanged form is a dead button with no reason attached.",
        "Pressing Restore generated rewrites the paragraph in silence. Nothing announces that the field's contents changed.",
        "Both field ids are literal strings while the form id is generated. Two of these mounted at once would point both labels at the first copy's fields.",
      ],
    },
    implementation: [
      "The seed is a zero-delay timeout in an effect keyed on `open` AND on both incoming values, so a prop change while the dialog is open does overwrite the form. What protects a submitted edit is the ORDER inside submit: `onSave` first, then `onOpenChange(false)`, so by the time the store's new value arrives the effect's `if (!open) return` has taken over. Swap those two lines and the form visibly rewrites itself as it closes.",
      "`onSave` receives the RAW text, not the trimmed one, because save-versus-restore is not this component's decision. `commitProjectSummaryEdit` treats an empty paragraph, or one equal to the generated sentence, as a restore and drops the override.",
      "The Restore control is withheld by comparing trimmed strings against `generatedSummary`. Pass `summary` and `generatedSummary` equal and the footer is the plain two-button pair. That is the only way to reach it.",
      "The phase select is `ModalSelect`, the shared native `<select>`, so this field and the Edit-project form's Phase field are one rung by construction rather than by two matching class strings.",
      "The submit button lives in the shell's footer, outside the `<form>`, joined to it by a `form` attribute against a `useId`. The two field ids beside it are literals.",
      "Its one caller loads it with `next/dynamic` behind a mounted flag, so a project page nobody edits never pays for the form.",
      "No third-party package is imported here; the shell, the field, the select and the textarea are all in-repo.",
    ],
  },

  // ── Review & capture ──────────────────────────────────────────────────
  "modals/manager-review-modal": {
    summary:
      "Request a review and record the reviewer’s decision.",
    usage: {
      use: [
        "Starting a manager review on an artifact that already carries a manager review packet.",
        "Recording the outcome once that review is under way. It is the same dialog: the artifact's own review state decides which job it is doing.",
      ],
      avoid: [
        "An artifact with no manager packet, or with a design packet. The component renders nothing at all rather than an empty dialog. For a plain confirmation, build one on `ui/action-modal`.",
        "Reading the packet. Both branches submit into the persisted artifact store, so opening this to look at the criteria is a write waiting to happen; render the criteria where the artifact lives instead.",
      ],
    },
    interaction: [
      {
        trigger: "Open on an artifact that is already in review",
        result:
          "The whole dialog changes job. The title, the description and the submit label all flip, and an Outcome choice plus a required feedback field appear. One value on the artifact does all of it. There is no mode to pass.",
      },
      {
        trigger: "Clear the rationale",
        result:
          "The submit disables in both branches. In the record branch the feedback field must also have something in it before the outcome can be written.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab / Shift+Tab", result: "Walks the rationale, then the three outcome buttons and the feedback field when they exist, then the footer." },
      ],
      focus: [
        "Nothing in the body asks for focus, so you land on the rationale, the one thing you always have to fill in.",
      ],
      semantics: [
        "The outcome choice is a real `<fieldset>` with a `<legend>`, and the acceptance criteria are a real list, so both keep their structure when the styling is stripped.",
        "Both textareas are labelled through the shared modal field, so each has a name.",
      ],
      gaps: [
        "The three outcome tiles are `aria-pressed` toggle buttons, not radios. A screen reader hears three independent toggles instead of one choice with three options, and nothing says only one can be on.",
        "Both textarea ids are literal strings rather than generated. Two of these mounted at once would share label targets, and the labels would point at the first.",
        "Nothing announces why the submit is disabled: an empty rationale in either branch, or empty feedback in the record branch.",
      ],
    },
    implementation: [
      "The branch is one derived boolean off the artifact's lifecycle review state. There is no mode prop, so the dialog cannot disagree with the artifact it was opened on.",
      "State is seeded ONCE, at mount: the rationale initialises from the packet and never re-seeds. That is why the one caller in `project-workspace.tsx` keys the element on the artifact id plus its review state. Remounting IS the re-seed. Drop that key and the second artifact opens wearing the first one's rationale.",
      "The `return null` guard sits after the hooks, so hook order is safe, but a null artifact, a missing packet or a packet of any other kind produces no dialog at all rather than an empty one.",
      "Submitting writes through `requestArtifactReview` or `recordArtifactReviewOutcome` into the persisted artifact store and closes immediately, without waiting for a result.",
      "The Outcome group is a local grid on `bg-muted` styled entirely through `aria-pressed:`, and deliberately not the shared `ModalSegmentedGroup`, whose radius and track fill differ. Converting it is a visual change, not a refactor.",
    ],
  },
  "modals/personal-tool-setup-modal": {
    summary:
      "Choose the workspace, repository, or folder for a tool.",
    usage: {
      use: [
        "Setting up one tool in the personal memory tab's preferred-tools list, and editing that address later.",
        "Removing an address that is already saved.",
        "Any tool whose setup is a single location. The field's label, placeholder and hint come from the tool itself, so one dialog serves every option in the list.",
      ],
      avoid: [
        "Credentials, tokens or an actual connection. It stores a location and claims nothing more; getting a harness running on this Mac is the setup rung inside the coding row's own menu, not a dialog.",
        "Choosing WHICH tool answers a lane. That is the tool menu on the row itself, and for the coding lane `right-panel/personal-harness-menu`.",
        "Anything that needs a second field. Two fields here would start to look like a login, which is exactly what this is not.",
      ],
    },
    placement: [
      "It portals out of the panel and centres over the canvas, so a dialog opened from a 320px drawer is not clipped by it.",
      "Remove sits at the far LEFT of the footer, away from Cancel and Save. It is a destructive path, and it only appears once there is something to remove.",
    ],
    responsive: [
      "The card is capped at a reading width and takes the full width below that, so on a narrow window it is a full-bleed sheet with a margin rather than a shrunken card.",
      "The body is capped against the viewport height and scrolls inside the card, so the footer's buttons are always reachable.",
    ],
    interaction: [
      {
        trigger: "Open on a tool that is already set up",
        result:
          "The field arrives filled with the saved address, one tick after the dialog opens, so editing starts from what is there rather than from blank. The title and the footer change too: Edit rather than Set up, and Remove setup appears.",
      },
      {
        trigger: "Type only spaces",
        result:
          "Save stays disabled and submitting does nothing. The value is trimmed before it is saved, so a padded address cannot be stored.",
      },
      {
        trigger: "Press Enter in the field",
        result:
          "Saves and closes. The footer's Save is tied to the form, so the keyboard route and the button do the same thing.",
      },
      {
        trigger: "Remove setup",
        result:
          "The address is cleared and the dialog closes in one press. There is no confirmation step, and the removal sticks: the tab treats an absent entry as removed rather than as never configured.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Cycles the address field, then Remove setup when it exists, Cancel and Save." },
        { keys: "Enter, in the field", result: "Submits the form: saves the trimmed value and closes." },
      ],
      focus: [
        "You land on the address field rather than on the close button, so a keyboard reader starts where the work is.",
      ],
      semantics: [
        "The card is a modal dialog, named by its title and described by the line under it, so a screen reader announces which tool is being set up before the field.",
        "The field has a real label tied to it by id, and the label is the tool's own wording rather than a generic one.",
      ],
      gaps: [
        "The hint under the field is not associated with it. A listener hears the label and the placeholder and never the sentence explaining the format.",
        "Save is disabled while the field is empty with nothing saying why, so a listener is told only that the button cannot be pressed.",
      ],
    },
    implementation: [
      "Built on the shared `ActionModal`. There is no Radix Dialog anywhere on this path, so do not go looking for one to configure.",
      "`open` is DERIVED from `target !== null`; there is no boolean. The component returns null outright on a null target, and the caller keeps it mounted so the exit animation has something to play.",
      "The field is local state seeded from the target on a timer after open. There is no prop for an unsaved edit, which is why a dirty field cannot be posed for a specimen.",
      "The footer's Save is outside the form element and reaches it by id. Keep that link or the button and the Enter key stop agreeing.",
      "Both Save and Remove write to the personal-memory store, which is per-visitor browser state, not workspace data.",
      "The title, the description and the field's label, placeholder and hint all come off the tool option. Adding a tool means giving it that copy, not adding a branch here.",
    ],
  },

  // ── Settings ──────────────────────────────────────────────────────────
  "modals/theme-settings-modal": {
    summary:
      "Choose light or dark appearance and adjust your workspace colors.",
    usage: {
      use: [
        "Changing app appearance or the active workspace theme from Settings.",
        "Reaching account, Mac app, bug-report and feature-request settings through the same dialog.",
      ],
      avoid: [
        "Using the live settings specimen to test draft edits. Its controls change the active workspace; the MD.12 specimens keep changes in local React state.",
        "Treating Done or Escape as Save or Cancel. Theme edits apply immediately; editor undo and the reset actions reverse changes.",
        "Adding project-specific preferences here. Those belong to the relevant project flow.",
      ],
    },
    placement: [
      "Uses the shared ActionModal positioned against the viewport, with the existing max-w-4xl cap.",
    ],
    responsive: [
      "From sm, the settings rail is 11.5rem wide and each section scrolls within the fixed min(34rem, 100svh - 13rem) body. Narrow screens put the rail above the section.",
      "From 850px, Appearance places Mode to the left of the 256px editor so its color pad, swatches, intensity and texture controls are visible together. Narrower screens stack these controls.",
    ],
    interaction: [
      { trigger: "Choose a swatch or edit a color node", result: "The active workspace theme updates immediately." },
      { trigger: "Choose Light, Dark or System", result: "The app-wide appearance updates through its existing owner. The theme preview follows the resolved appearance." },
      { trigger: "Close and reopen", result: "The section returns to Appearance, with the saved theme and a fresh editor undo history." },
      { trigger: "Reset theme", result: "Selects the default workspace theme without changing the appearance mode. More options also provides Reset custom theme." },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab / Shift+Tab", result: "Reaches settings navigation, the Mode radios, color nodes, preset swatches, intensity, texture controls and footer actions." },
        { keys: "Arrow keys", result: "Change Mode through its native radios; move a focused color node or adjust a focused intensity or texture amount control." },
        { keys: "Command/Ctrl+Z", result: "Undoes a theme edit while focus is in the editor. Shift adds redo. Text inputs keep their own undo behavior." },
        { keys: "Escape", result: "Closes Settings and keeps changes already applied." },
      ],
      focus: [
        "Editor focus returns to the neutral pad or primary node when undo or redo removes the previously focused control.",
      ],
      semantics: [
        "The Settings navigation marks its current section with aria-current. Mode retains its fieldset, legend and three native radios.",
        "The shared picker exposes named color-node buttons, grouped swatches and amount sliders. The surrounding app chrome previews edits directly.",
      ],
    },
    implementation: [
      "ThemeSettingsModal subscribes to the shared theme store and mounts WorkspaceThemePicker with the selected id and complete custom theme.",
      "The picker is keyed by active workspace and dialog session so undo cannot cross workspace boundaries or a closed settings session.",
      "workspaceThemeForSelection resolves appearance-aware values. The app chrome and workspace marks consume the shared color-role owner.",
    ],
  },
  "modals/workspace-theme-picker": {
    summary:
      "Choose workspace colors, intensity, and texture.",
    usage: {
      use: [
        "Editing the active workspace theme in Settings, with immediate application.",
        "Choosing a workspace theme during creation or editing. Compact mode starts with preset rows that reveal the same controls when activated.",
        "Reviewing draft themes in the interactive MD.12 specimens. The editor follows local draft props without writing preferences.",
      ],
      avoid: [
        "Building a separate theme picker for another entry point. Use the shared controlled component and let its parent own persistence.",
        "Treating the secondary nodes as independent gradient stops. They follow the primary through the shared linked-palette model.",
        "Claiming the reconstructed polar response or procedural textures are exact native Arc equations. Those details remain adaptations documented in the research record.",
      ],
    },
    responsive: [
      "The editor fills its containing form or floating submenu. Its square dotted pad keeps a 32px primary node and 20px secondary nodes; selecting a secondary does not enlarge it.",
      "Nine circular swatches fit on each of five rows, with all 45 choices displayed together. Colored rows follow hue from red through pink; grayscale runs light to dark. Intensity and Texture each have their own horizontal slider row.",
      "Compact disclosure preserves the draft and undo history while closed. Remount the component for a different workspace or editing session.",
    ],
    interaction: [
      { trigger: "Add or remove a color", result: "The palette moves between one, two and three linked colors while preserving its primary. Remove decrements the count. At zero, the neutral pad and swatches can add the first color; amount controls remain disabled." },
      { trigger: "Activate the neutral pad", result: "Creates the first color and focuses its primary node. Choosing a swatch also leaves the neutral state." },
      { trigger: "Choose a preset swatch", result: "Applies a color or blend from one of the five visible rows: colors, blends, pastels, muted colors and grayscale." },
      { trigger: "Drag a node or use its arrow keys", result: "Changes the linked palette through the shared polar model. A pointer gesture is one undo step, including multiple preview updates." },
      { trigger: "Adjust Texture", result: "Changes the texture amount from 0% to 100%; new color compositions start at 40%." },
    ],
    accessibility: {
      keyboard: [
        { keys: "Enter / Space", result: "Activates a focused swatch or neutral pad." },
        { keys: "Arrow keys", result: "Moves the focused color node or adjusts a focused amount control. Shift makes a node step larger." },
        { keys: "Delete / Backspace, on a node", result: "Reduces the palette count and preserves focus on the primary node or neutral pad." },
        { keys: "Home / End", result: "Sets the focused intensity or texture amount to its minimum or maximum." },
        { keys: "Command/Ctrl+Z; Shift for redo", result: "Reverses editor changes while preserving focus. Text inputs, color inputs, textareas and editable content keep their native undo." },
      ],
      focus: [
        "Neutral entry focuses the new primary. Removing the final color or undoing entry focuses the neutral pad, so keyboard interaction can continue.",
        "Pointer capture and pointer-id guards isolate color-node gestures. Native range inputs retain keyboard controls.",
      ],
      semantics: [
        "Each color node has a name, a current hex description and shared keyboard instructions. Amount controls expose their ranges and current values.",
        "Mode is a segmented control. Compact creation starts with the same preset rows; activation reveals the remaining controls without replacing the focused swatch.",
      ],
    },
    implementation: [
      "WorkspaceThemePicker receives themeId, customTheme and their change callbacks. It owns only presentation state, pointer gestures and local undo/redo history.",
      "workspace-theme-composition owns node counts, linked hues, polar positions, intensity and texture rendering. workspace-theme-picker-presets owns the five preset groups and color-space-converted source palette.",
      "workspace-theme-preview owns an ephemeral document-local lease. Cancel, unmount or account changes restore the current stored workspace theme; previews do not persist draft data.",
      "The selected primary color is available as --workspace-theme-color; the same role owner drives chrome, workspace marks and drop outlines. Only Graphite and user compositions remain as persisted theme choices.",
    ],
  },
  "modals/settings-mac-app-section": {
    summary:
      "Download and set up the Mac app.",
    usage: {
      use: [
        "The Mac app entry in the settings dialog's left rail.",
        "The one place in the product that explains Gatekeeper. A reader whose Mac has just refused the app has nowhere else to be told why.",
      ],
      avoid: [
        "Version, size or checksum. Those live on the `/download` page, which this section links out to, because the build's real address must never be shipped into the app itself.",
        "A signed-app install flow. The four approval steps exist only because this build is not Developer ID signed; notarize it and the whole middle block becomes wrong rather than merely redundant.",
        "A general downloads page. This section knows about one artifact, the macOS testing build, and hard-codes its route.",
      ],
    },
    responsive: [
      "The download card is a wrapping flex row: on a narrow panel the Download button drops below the icon and the app name rather than squeezing them.",
      "The Gatekeeper screenshot is full width up to a 30rem ceiling, so it fills a narrow settings panel and stops before it outgrows a wide one.",
      "The section scrolls inside the settings dialog's fixed-height box and declares no width or height of its own.",
    ],
    interaction: [
      {
        trigger: "Press Download",
        result:
          "The archive streams from the desktop archive route. It is a download rather than a navigation, so the reader stays in the settings dialog with the workspace behind it.",
      },
      {
        trigger: "Press Version, size and checksum",
        result: "Opens the public `/download` page in a new tab, because the manifest cannot be rendered here.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab / Shift+Tab", result: "Two stops in the whole section: the Download control and the `/download` link. Everything else is text and images." },
      ],
      focus: [
        "The Download control is a Button rendered as an anchor, so to the keyboard and to a screen reader it is a link, not a button. It wears the app's ordinary focus ring.",
      ],
      semantics: [
        "The section is labelled by its own Mac app heading, so it announces as a named region when the rail swaps to it.",
        "The app icon is empty-alt and `aria-hidden`; the name is the text beside it.",
        "The Gatekeeper screenshot carries a full sentence of alt text naming the row and the Open Anyway button, because that image is instruction rather than decoration.",
        "The download glyph inside the button is `aria-hidden`, so the control's name is the single word Download.",
      ],
      gaps: [
        "The step numbers are painted into `aria-hidden` circles rather than coming from the list's own markers, so what is drawn and what a listener is told about position are two separate facts. They agree today only because the list is static.",
        "Nothing tells a reader on Windows or Linux that this download will not run for them. The section renders identically on every platform.",
        "The rail button that reveals this section marks itself `aria-current=\"page\"` but the section is not a panel and carries no `aria-controls`, so nothing announces that the content beside the rail changed. That shortfall belongs to `modals/theme-settings-modal` and shows through here.",
      ],
    },
    implementation: [
      "No build manifest here, and that is a security boundary rather than a layout choice: this is a client component, and the manifest carries the credentialed Blob URL. `verify:desktop-trust-token` fails the build if it is read in.",
      "MacAppIcon is a local 20×20 download glyph exported with the section. It accepts className and is distinct from the product app image beside the button.",
      "The section takes no props and holds no state. Everything it can show is in the file: the four approval steps, the two images and the two links, which is why its resting cell is its only cell.",
      "The screenshot is cropped to the Security block deliberately. At settings-panel width the rest of the System Settings window adds nothing, and every row above it pushes Open Anyway below that pane's fold.",
      "The settings dialog's rail resets to Appearance on every close, so this section cannot be opened onto from a prop. Mount the section directly to capture or embed it.",
    ],
    dependencies: [
      {
        name: "next: Image",
        href: "https://nextjs.org/docs/app/api-reference/components/image",
        role: "serves both bitmaps, the app icon and the Gatekeeper screenshot, as statically imported assets so their intrinsic size is known at build time and their space is reserved before they load. The download glyph is not one of them. It is inline SVG in this file.",
      },
    ],
  },
  "modals/settings-help-section": {
    summary:
      "Answers to common questions about the app.",
    usage: {
      use: [
        "The Help & getting started entry in the settings dialog's rail.",
        "Short answers a reader can scan without leaving the dialog. Its own description sends anything longer to workspace chat, which can reason over the reader's actual project.",
      ],
      avoid: [
        "Long-form documentation. Each answer is one short paragraph in a bordered card; material that needs more belongs on its own page, linked out the way `modals/settings-mac-app-section` links to `/download`.",
        "A support channel. Nothing here takes input or files anything. For a problem the reader wants looked at, the report-a-bug form is two entries down the same rail (`modals/settings-feedback-forms`).",
      ],
    },
    responsive: [
      "One column of full-width cards at every width. It scrolls inside the settings dialog's fixed-height box and sets no width or height of its own.",
    ],
    accessibility: {
      focus: [
        "Nothing in this section is focusable. Tab passes straight through it from the settings rail to the dialog's footer.",
      ],
      semantics: [
        "The section is labelled by its own heading through the shared support wrapper, the same one both feedback forms use, so all three announce as named regions.",
        "The articles are a real `<dl>`: each question is a `<dt>` and its answer the `<dd>` beneath it, so the pairing survives the styling being stripped.",
      ],
      gaps: [
        "There is no disclosure. Every answer is rendered open, so a listener hears each one in full before reaching the next question and cannot scan the questions alone.",
        "Nothing announces that the rail button replaced the content beside it. This is the same missing panel semantics `modals/theme-settings-modal` records, showing through here.",
      ],
    },
    implementation: [
      "Takes no props and holds no state. It is the only settings body that renders identically on every machine, which makes it the reference for what a support section's heading and description are supposed to look like.",
      "The articles are data: `HELP_ARTICLES` lives in the feedback intake module beside the impact options and the intake types, so the help copy sits with the flow it belongs to rather than inside this component.",
      "That same array backs two other exports in the intake module, a question matcher and a corpus prompt builder, so an article added for this page also changes what a generated help answer can draw on.",
      "No third-party package is imported for this section.",
    ],
  },
  "modals/settings-feedback-forms": {
    summary:
      "Report a bug or request a feature.",
    usage: {
      use: [
        "The Report a bug and Request a feature entries in the settings dialog's rail.",
        "A report a reader can file in under a minute. Only the title is required on either form and every other field is marked optional.",
      ],
      avoid: [
        "Mounting either one in a fixture, a preview or a capture harness. Submitting files a real record in the backlog; for a photographable success screen, the shared one is documented on `ui/action-modal`.",
        "Forking one of them to add a field. They share a section wrapper, a submit row and one submit hook. A change that should be true of both belongs in those three, not in one copy.",
        "A back-and-forth. Neither form has a reply channel: the record is filed and the section is replaced by a confirmation. For a conversation, workspace chat is the surface.",
      ],
    },
    responsive: [
      "The feature form's three impact cards stack to one column below a 420px viewport, the only breakpoint in either form.",
      "Every impact card is `min-h-11`, which keeps it thumb-sized on a coarse pointer.",
      "The submit row wraps, so on a narrow panel the error line and the button stack rather than overflowing.",
      "Nothing reserves space for the error line, so an errored form is one line taller than a resting one.",
      "Both sections scroll inside the settings dialog's fixed-height box and set no width of their own.",
    ],
    interaction: [
      {
        trigger: "Clear the bug form's consent box",
        result:
          "Submit disables. The box defaults to CHECKED and gates the form alongside the title, so clearing it stops the report rather than filing a quieter one.",
      },
      {
        trigger: "Submit",
        result:
          "The button reads Sending… and disables. On success the whole form is replaced in place by a confirmation under a rewritten heading and description; on failure an error line appears to the left of the button and the form stays exactly as it was, with everything still typed.",
      },
      {
        trigger: "Pick an impact",
        result:
          "The chosen card takes a border and a fill. \"Would help\" is selected for you, so the question can never be left unanswered.",
      },
      {
        trigger: "Leave a filed form and come back",
        result:
          "It is blank again. The submitted state is never reset in place. The rail unmounts the section on the next swap, and that is what clears it.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab / Shift+Tab", result: "Walks the title, each optional field, then the consent box or the impact group, then submit." },
        { keys: "Arrow keys, on the impact options", result: "Native radio-group behaviour. The inputs are real radios sharing one name and only visually hidden, so the arrows move the selection." },
      ],
      focus: [
        "The impact radios are `sr-only` rather than hidden, so they keep focus and keyboard behaviour; the ring is drawn on the label card around them by `focus-within`.",
        "The consent panel draws its own `focus-within` ring, at a weaker strength than the impact cards': the checkbox inside it is a real, visible control.",
        "Nothing asks for focus. These sections are swapped in after the settings dialog has already opened, so focus stays on the rail button that revealed them.",
      ],
      semantics: [
        "Each section is labelled by its own heading through the shared support wrapper.",
        "Every labelled control is the same modal field the create and edit dialogs use, so the settings forms and those dialogs share one label rhythm rather than two.",
        "The word \"optional\" is rendered inside the label element, so it is announced as part of the field's name rather than being a colour a listener never gets.",
        "The impact options are a real `<fieldset>` with an `sr-only` `<legend>` repeating the question, so the group has a name of its own.",
        "The error line is `role=\"alert\"`, so a failed submit is announced without the reader going to look for it.",
      ],
      gaps: [
        "Both title fields are marked `required`, but submit is disabled until the title is non-empty, so the browser's own validation message can never fire. The dead button is the only feedback and it explains nothing. On the bug form it is dead on two counts, the second being the consent box.",
        "Nothing announces the success. The form is replaced by a confirmation inside the same section and the heading does not move, so a listener is not told the content changed.",
        "The field ids are literal strings. They are unique across these two forms, so mounting both at once is safe, but a third copy of either would cross-wire its labels.",
      ],
    },
    implementation: [
      "Three shared pieces carry both forms and everything else is per-form: the support section wrapper (heading, description, scroll box), the submit row (button plus inline error slot), and the submit hook that owns saving, error and submitted and makes the POST.",
      "The record filed is the same one the guided canvas conversation files, with the same fields, the same feedback endpoint and the same backlog, and with the intent set to bug or feature. The long summary string is assembled here from the answers, with \"Skipped\" standing in for an omitted optional field.",
      "The success branch returns a whole support section of its own rather than swapping only the body, which is how the heading and the description change with it.",
      "The submitted flag is never reset. Once a form has been filed, the only route back to a blank one is unmounting the section, which the rail does on the next swap and the dialog does on close.",
      "Neither section takes props, so every variant either has is internal state. That is why saving, submitted and error are enumerated as unreachable on the /ds page rather than mocked.",
      "The one colour decision in the file is the accent passed to the success block, and both forms pass the same one.",
      "No third-party package is imported: the POST is `fetch`, the record ids are `crypto.randomUUID()`, and every control is an in-repo primitive.",
    ],
  },
}
