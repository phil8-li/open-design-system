// Guidance for the `right-panel` group — Right panel, 46 components.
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

export const DS_GUIDANCE_RIGHT_PANEL: Record<string, DsComponentGuidance> = {
  // ── Panel shell ───────────────────────────────────────────────────────
  "right-panel/right-panel": {
  summary: "Read details and connected content beside your project.",
  usage: {
    use: [
      "Persistent artifact, team, context and document readers."
    ],
    avoid: [
      "Short choices or confirmations use their action menu or dialog."
    ]
  },
  responsive: [
    "Desktop uses a docked column. Compact screens use a full-page reader with Back and safe-area spacing."
  ],
  interaction: [
    {
      trigger: "Open Details on a phone",
      result: "The reader fills the viewport; Back returns to the existing chat and draft."
    },
    {
      trigger: "Escape",
      result: "The focused inner control handles Escape first; the reader closes only when its host permits it."
    }
  ],
  implementation: [
    "The workspace route owner retains browser history and selected content. Keep resident editors mounted while their parent reader changes presentation."
  ]
},
  "right-panel/panel-header": {
  summary: "Switch between the views available for this artifact.",
  usage: {
    use: [
      "The shared header for connected files, saved design screens, details and version history."
    ]
  },
  interaction: [
    {
      trigger: "Choose a tab",
      result: "The panel shows that view. Closing a transient tab selects an available neighbor."
    }
  ],
  responsive: [
    "Browser tabs scroll within the header. On compact pages, Back returns to the prior view."
  ],
  implementation: [
    "The capability owner supplies the tab set. Publish appears only for an unpublished artifact change. Install-build UI is retired."
  ]
},
  "right-panel/panel-empty-state": {
    summary:
      "A short explanation when the panel has no artifact.",
    usage: {
      use: [
        "The panel body whenever no artifact is attached, including the first visit to a details page.",
        "Teaching the panel's job on the real surface, at the moment it is empty, instead of in a tour that has to be dismissed.",
      ],
      avoid: [
        "The state where an artifact IS attached but chat has not drafted anything yet. That is `right-panel/artifact-empty-state`, which names the artifact's own type and its next edit.",
        "Any other empty surface. Both lists here are specific to this panel: the create tiles mirror the create modal's groups and the steps describe how an artifact ships.",
      ],
    },
    placement: [
      "Sits directly on the panel fill with no card behind it, so it reads as a placeholder rather than as content.",
      "Vertically centred in the body, which means it needs a height-bounded parent. In an auto-height box it reads top-aligned instead.",
    ],
    responsive: [
      "Both grids are auto-fit with pixel minimums, so the column count is a genuine width branch rather than a breakpoint. That matters because the panel is drag-resizable and no viewport breakpoint tracks that.",
      "At the 320px floor both collapse to a single column. At 720px the create tiles reach three across and the flow steps two.",
      "The hero column is capped at a small measure and stays centred, so it does not stretch as the panel widens.",
    ],
    accessibility: {
      semantics: [
        "A real heading for the panel's name, an eyebrow heading over each of the two groups, and the groups themselves as a list and an ordered list, so the count and the order are announced.",
        "Every icon is decorative and hidden; the label beside it carries the meaning.",
        "The step numbers are rendered as text in the step title, so they are read out rather than being list-marker styling a screen reader may skip.",
      ],
      gaps: [
        "The six create tiles look like buttons and are not. They name the create menu but do not open it, so there is nothing here to focus and no keyboard route from the teaching state to the action it describes.",
        "The heading level is fixed. Dropped into a surface with a different heading structure, this state's headings will not nest correctly.",
      ],
    },
    implementation: [
      "The create list is authored to mirror the create modal's top groups. When those groups change, this list has to change with them. The whole point of the state is that it names the real menu.",
      "Both grids must stay `auto-fit`. Swapping them for breakpoint columns silently reintroduces the bug the pixel minimums exist to avoid: the panel's width is a drag, not a viewport.",
      "Purely presentational and prop-less. It reads nothing from a store, so it can be dropped into any bounded box for a specimen.",
    ],
  },
  "right-panel/artifact-empty-state": {
    summary:
      "The starting details for an attached artifact.",
    usage: {
      use: [
        "The Details body of an attached artifact with no working copy, no imported source and no docked design surface behind it.",
        "The moment a reader needs to know what a chat edit would even do to this particular artifact. The copy is per type, not generic.",
      ],
      avoid: [
        "The no-artifact case. With nothing attached the panel shows `right-panel/panel-empty-state`, which teaches the panel rather than the artifact.",
        "An imported Google Doc. Its value IS the linked document, so an import shows its real body immediately and never reaches this state.",
        "A docking design surface. Its spec is the only thing it has to show, so the teaching rows would be standing where the content belongs.",
      ],
    },
    placement: [
      "One centred column on the panel fill: no card, no dividers, styled like the chat composer's suggestion rows so the two read as the same family.",
      "Vertically centred against a minimum height, so it holds the same position whether the panel is short or tall.",
    ],
    responsive: [
      "The column is capped at a small measure and centred, so widening the panel adds margin rather than line length. Nothing here restacks.",
    ],
    accessibility: {
      semantics: [
        "The three rows are a list, so their number is announced before the copy.",
        "Each row's accent chip is decorative and hidden; the row's own title says which of the three it is.",
      ],
      gaps: [
        "Nothing here is focusable, and the copy names controls that live elsewhere. Publish changes sits in the panel header and Promote to workspace in the details footer. A keyboard reader is told what to do next and given no route to it from this state.",
        "Neither row title is a heading, so this state is invisible to a headings list.",
      ],
    },
    implementation: [
      "The copy table is keyed by DERIVED category, not by kind, and the four doc categories deliberately share one entry so the panel names the Doc type rather than each sub-kind.",
      "The lookup casts past the doc categories. A category that is in neither the doc list nor the table resolves to undefined at RUNTIME rather than failing the build. Adding a category means adding it to one of the two.",
      "Only two fields of the artifact are read: the card feeds the category derivation, and visibility picks the third row's fork. It fetches nothing and subscribes to nothing.",
      "Accent chips are mixed from a workspace accent into the card fill at low strength, with the accent itself as the glyph colour. One accent per category, matching the card and the category badge elsewhere. Do not introduce a chip colour that is not already that artifact's accent.",
    ],
  },
  "right-panel/panel-reveal": {
    summary:
      "A short fade as panel content appears.",
    usage: {
      use: [
        "The right panel's body, with an optional lead only when key-context source marks are flying.",
        "Rows built in a list, where each row needs to know its position so a long list ripples down instead of flashing on.",
      ],
      avoid: [
        "Moving anything. This fades and nothing else. The flight is the hero of this opening, and a second thing travelling on the same frames reads as drift rather than as choreography.",
        "Any surface outside the panel. Leaving the primitives unwrapped is the designed default and costs nothing, so a list reused elsewhere needs no switch to turn the reveal off.",
        "An entrance for a whole page or a card grid. This is tied to one panel's open state; for a card's own arrival reach for the shared card entrance instead.",
      ],
    },
    responsive: [
      "Rows past the fifth all share the last beat. Without that cap a forty-row roster would take about a second to finish arriving, and the ripple would read as loading.",
    ],
    interaction: [
      {
        trigger: "Open the panel",
        result:
          "The body waits 120ms for the flight to visibly leave the pile, then each row's heading, name and subtitle come up 55ms apart, with a further 18ms per row down the list.",
      },
      {
        trigger: "Close the panel",
        result:
          "Everything fades together, faster, and with no wait at the front. Leaving is not an event, and the tokens fly home across a panel that has already gone quiet.",
      },
      {
        trigger: "Arrive on a panel that is already open",
        result:
          "Full opacity on frame one. There is no entry keyframe, so a page that loads with the panel open does not stage itself in at nobody.",
      },
      {
        trigger: "Switch the flight arc off",
        result:
          "The 120ms wait is dropped. Nothing is flying, so the same delay would be the panel sitting empty, exactly the lag the wait was added to avoid. The per-tier and per-row beats stay, because the list is still assembling.",
      },
      {
        trigger: "Reduced motion",
        result:
          "One short crossfade for the whole body: no wait, no tiers, no per-row ripple. The panel sliding in is arrival enough on its own.",
      },
    ],
    accessibility: {
      semantics: [
        "It contributes no roles and no labels. Each staged element is a plain block wrapper; the headings, lists and rows around it carry the structure.",
      ],
      gaps: [
        "A closed panel's body is at zero opacity and nothing else. It is not hidden from the accessibility tree and not removed from the tab order, so a screen reader can read rows that are invisible, and Tab can land on them.",
        "Nothing announces that the list finished arriving. The ripple is purely visual, and a listener gets the same content whether it staged or not.",
      ],
    },
    implementation: [
      "With no provider above it a staged element is a plain `div` at full opacity, so the box the layout is built around never depends on whether the thing animates.",
      "The provider takes ONE subscription to `panel-stage-store.ts` for the whole body and hands the timing down context. Fifty rows reading the store directly would be fifty subscribers woken by every design-control keystroke.",
      "Every beat is a design-tunable number in that store, and its defaults ARE the shipped choreography. The store simply keeps handing them out in production, so the panel never has to mount for the reveal to be correct.",
      "`lead` is zeroed unless `flightActive` and the pile arc are both enabled. It is the hero's beat, not a taste knob; with nothing flying it is a delay in front of nothing.",
      "`PanelRowIndex` renders no DOM. It is a context provider only, which is what makes it legal inside a `.map` where a hook per row would not be.",
      "`initial={false}` is load-bearing: it is what makes a panel that loads open correct on frame one.",
      "The reduced-motion branch lives here because Motion writes the transition inline; the stylesheet backstop cannot reach a JS `delay` or `duration`.",
    ],
    dependencies: [
      {
        name: "motion: animate and useReducedMotion",
        href: "https://motion.dev/docs/react-animation",
        role: "tweens the opacity and reports the reduced-motion preference. The tier and row beats, the lead, the cap on rippling rows and the no-provider escape hatch are this repo's.",
      },
    ],
  },
  "right-panel/personal-harness-menu": {
    summary:
      "Model and effort choices for your coding tool.",
    usage: {
      use: [
        "The coding row of the Tools on this device list, the only row in that list with more than one thing to decide.",
        "Telling the reader where a turn will be answered before they spend it: on a tool installed on this machine, at an address they pointed a self-hosted row at, or nowhere yet.",
        "Changing the default the whole app uses. The choice is not scoped to this panel.",
      ],
      avoid: [
        "The Design and Writing rows. Those answer one question, so the shared tool menu's flat list of names is the whole menu they need.",
        "The same three axes inside a conversation. That is the composer's harness section, which keeps the menu open across all three moves and adds the send-to lanes; this one commits a default and closes.",
        "Showing an effort control for a tool that has no rungs. Absent is the designed answer here, not disabled: a rung list with nothing in it teaches the reader the menu is decorative.",
      ],
    },
    placement: [
      "It is appended to a menu that already lists the tools, so the first thing it draws is the rule under them.",
      "Model and effort open as submenus rather than sitting inline. The model list belongs to the chosen tool and the rungs belong to the chosen model; flattened into one list, the menu would offer one tool's model under another.",
      "All three rows share one trailing value column. The Runs line is laid out as a submenu trigger with the chevron replaced by a spacer of the same width, so its value lands in that column instead of flush right.",
    ],
    responsive: [
      "The submenus are fixed widths, wider for the model roster and narrower for the rungs, and long values truncate rather than widening the menu.",
    ],
    interaction: [
      {
        trigger: "Pick a model or an effort rung",
        result:
          "The choice is saved as the profile default for this browser and the whole menu closes. The chat composer reads the same default, so its harness pill changes with it.",
      },
      {
        trigger: "Switch to a model that cannot run at the current effort",
        result:
          "The effort is clamped onto the new model's rungs on the way through, so a mini model reached from the top rung lands somewhere it can actually run.",
      },
      {
        trigger: "Open the menu on a machine with nothing installed",
        result:
          "The Runs line is absent. That is also what an unanswered availability check looks like, deliberately: a column reading Not set up on every row is a complaint rather than information.",
      },
      {
        trigger: "The chosen harness already answers on this Mac",
        result:
          "The last rung disappears. Absence is its success state, and the Runs line above is the whole readback. It asks about the chosen harness alone, so a signed-out Codex still offers it while Claude Code is running fine.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Down / Up", result: "Walks the rows and skips the Runs line, which is plain text rather than a menu item and never takes focus." },
        { keys: "Right, on Model or Effort", result: "Opens that submenu and moves into it. Left closes it and returns to the row." },
        { keys: "Enter", result: "Commits the focused model or rung and closes the whole menu." },
        { keys: "Escape", result: "Closes the submenu, then the menu, returning focus to the button that opened it." },
      ],
      focus: [
        "Focus returns to the tool row's own trigger when the menu closes. That is the primitive's behaviour and nothing here overrides it.",
        "The check mark's slot is reserved on every model row whether or not the mark is drawn, so walking the list does not shift the text under the highlight.",
      ],
      semantics: [
        "The two axis rows are submenu triggers, so they announce that they open something. The Runs line is not a control and is announced as text.",
        "The current model and the current effort are visible text inside the row that opens each submenu, so the state is read out before the submenu is entered.",
      ],
      gaps: [
        "The check mark is hidden and the rows carry no checked state. Inside the model submenu a listener is never told which model is selected. Only the trigger row outside it says so, and the same is true of the effort rungs.",
        "The sentence behind Local or Not set up (where it runs from, or what this machine is missing before it can) lives only in a hover title. It is effectively pointer-only.",
        "Nothing announces that a choice was saved. The menu closes and the panel row's subtitle behind it changes, with no live region between the two.",
        "The availability answer can arrive after the menu is open, so the Runs line may appear under a reader who has already started walking the list.",
      ],
    },
    implementation: [
      "Availability is read from the module store through a hook, not passed in. That is why the tier cannot be set from a fixture: a specimen shows whichever tier the machine it was photographed on is in.",
      "There are THREE availability outcomes and only two pictures: unknown, known-with-nothing-local, and known-with-something-local. The first two both draw nothing, on purpose.",
      "The transport claim is made about the harness AND the model. An installed tool that cannot serve the model on the row reads Not set up exactly like a missing binary does, so the model is passed to the mark rather than only the tool.",
      "Whether the effort submenu exists is decided by the resolved selection's rung list, never by the tool's name. One tool has no effort axis at all and the mini models run at a single setting.",
      "Each rung is spelled in the tool's own vocabulary: the top rung is Extra High on one and Deep on another. The ladder underneath is shared so a switch carries the intent across; the words are not.",
      "Selection writes go through the harness seam and never straight to the store, because switching model has to clamp the effort onto the new model's rungs.",
      "Unlike the composer's version of this menu, these rows do NOT cancel close-on-select. Picking a model closes the whole menu, which is the difference between setting a default and composing a turn.",
      "Getting the harness running is a rung, not a modal and not a callback: `chat/harness-local-setup`, the same component the composer's agent pill mounts. Nothing is threaded down to it: it takes the resolved harness and asks the seam itself, so the panel cannot offer a step the pill does not.",
      "That rung asks about the SELECTED harness, never the roster. The item it replaced asked the roster and withdrew the moment anything at all answered locally, which is why a reader on a signed-out Codex beside a working Claude Code used to be shown nothing.",
      "The availability probe is one same-origin request, de-duplicated by a single in-flight promise, and the composer kicks it off from a long-lived mount so the answer is usually cached before this menu opens. It never dials the loopback bridge unless a pairing token is already in this browser.",
      "This code lives outside the shared tool menu deliberately. The Design and Writing rows must keep the menu they have, and the cheapest guarantee is that only the coding row renders this.",
    ],
    dependencies: [
      {
        name: "radix-ui: DropdownMenu (Sub, SubTrigger, SubContent, Separator, Item)",
        href: "https://www.radix-ui.com/primitives/docs/components/dropdown-menu",
        role: "the submenus, the roving focus, the typeahead and the close-on-select this file leaves in place. The Runs line is deliberately NOT one of its items: a row that takes focus and then refuses to act reads as broken, where a line of text reads as a caption.",
      },
    ],
  },

  // ── Tabs ──────────────────────────────────────────────────────────────
  "right-panel/team-tab": {
    summary:
      "The project’s team and requests to join.",
    usage: {
      use: [
        "The Team tab at any workspace level (product group, area, pod, project) and on the project details view. The same two sections everywhere.",
        "Separating who is accountable from who is building, without inventing a badge to do it.",
        "Handing an admin the standing join requests. On a space with nobody on it, answering an ask is the only thing there is to do.",
      ],
      avoid: [
        "Reading one person in depth. That is the profile card the avatar opens, on `right-panel/people-list`.",
        "The reader's own settings and tools. The My-projects root has no roster, and shows the one Memory tab in place of this tab.",
        "Deciding who counts as an admin. The tab tags the names it is handed, and that question is answered upstream, because a folder grant is about the whole spine rather than about this one list.",
      ],
    },
    placement: [
      "First tab of the workspace set, and the only one that is never dropped. Key context can be withheld from a viewer; Team always answers whose space this is.",
      "Join requests are rendered above the roster AND above the empty state. An unanswered ask outranks a list of names.",
      "Invite has exactly one seat at a time. While the member list has people it rides the section heading; when the list is empty the empty state carries it and the heading drops it.",
    ],
    responsive: [
      "The tab has no breakpoint of its own. It takes the panel's width, which the reader sets by dragging, and it never restacks. Names truncate; the Admin label sits outside that truncation.",
      "The gap between the stacked sections is a variable the Right panel control folder can tune live, with the shipped 24px as its fallback.",
    ],
    interaction: [
      {
        trigger: "Hand the tab a roster where everyone is also a driver",
        result:
          "The member section says everyone here is already a driver rather than nobody has joined. Two different facts, and the second one would be a lie.",
      },
      {
        trigger: "Show the tab to a viewer who cannot review requests",
        result:
          "The requests section does not render at all. Someone who cannot decide is never told that a stranger asked.",
      },
      {
        trigger: "Open a space with nobody on it",
        result:
          "A roster that was READ and is empty keeps the ordinary Team members section: the header keeps Invite and the empty lockup carries its own, so the reader can act from either. A roster that could not be read takes the whole tab instead, with no action at all, because there is nothing to invite into until it is back.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Walks each row twice: the face, which opens the profile card, then that person's actions button. A ten-person roster is twenty stops." },
        { keys: "Tab, on a section heading's Invite", result: "Reaches it before the rows beneath it, because the heading comes first in the DOM as well as on screen." },
      ],
      focus: [
        "A row's actions button reveals itself when focus lands inside the trailing cluster, so the keyboard route is the same route the pointer takes.",
      ],
      semantics: [
        "Each section is a landmark-free `section` with an uppercase eyebrow heading; the roster underneath is a real list, so a screen reader announces how many people are in it.",
      ],
      gaps: [
        "Nothing announces a roster change. Approving a request or removing a person re-renders the list with no live region, so a listener learns about it by walking back through the rows.",
        "The two sections are told apart only by their headings. There is no `aria-labelledby` tying a list to the heading above it, so a listener who lands mid-list cannot tell a driver from a member.",
      ],
    },
    implementation: [
      "The roster comes from `useWorkspaceRoster`, never resolved inline. The space header and team panel read the same ordered member list.",
      "OMITTED is not EMPTY. An absent roster means seed people deterministically from the seed; `[]` means the space genuinely has nobody. Collapsing the two invents a team for an empty space.",
      "The tab renders the owner's `ordered` array as ONE list, admin seats first, then everyone else. The owner still subtracts its `drivers` rung from the member pool by NAME, so a person passed twice appears once.",
      "Every gate asks one `PermissionSet` and the tab never compares a role, so a capability that moves between roles moves in `@/lib/permissions` alone. `canInvite` survives only as the pre-permissions answer, and `permissions` wins wherever both arrive. The Admin tag itself is `isProjectAdmin` from the same module, resolved before the roster reaches this tab.",
      "There is no ACL backend. An absent handler leaves its control on the page as a prototype affordance, because removing it would misreport what the viewer is allowed to do. The capability flags are what hide a control.",
      "Each row is wrapped in `PanelRowIndex`, which renders no DOM. It only tells a row where it sits so the panel's staged reveal ripples down the list instead of the section flashing on at once.",
      "Team rows render their own avatars without flight registrations. They begin revealing immediately when the panel opens.",
    ],
  },
  "right-panel/key-context-tab": {
    summary:
      "The documents, chats, and meetings behind a project.",
    usage: {
      use: [
        "Catching up on a space: what to read first, where the work is announced, where decisions land.",
        "Any workspace level, beside Team, where the context lives in tools outside this app.",
        "Pointing at a Drive file the reader can then read in place, without leaving the workspace.",
      ],
      avoid: [
        "The full set of anything. A section holds at most three rows on purpose. This is the canonical short list, and the space's own artifact surfaces are where everything else lives.",
        "The work this team produced. Artifacts are first-class objects with cards and detail views; key context is links to places that belong to other tools.",
        "A reader's own documents and tools. Those are personal, and live on `right-panel/personal-memory-tab`.",
      ],
    },
    placement: [
      "Second in the workspace tab set, and the one workspace tab that can be absent entirely: the shell asks whether this reader has anything to see before it offers the tab at all.",
      "Three sections in a fixed order (Documents, Chats, Meetings), so the tab reads the same way on every space, even when a section is missing.",
      "The first row of each section is where the space header's pill for that category lands, including when the section is empty and the pill is flying to a greyed mark.",
    ],
    responsive: [
      "Rows take the panel's width and truncate to one line of title over one line of subtitle. The 36px provider mark is fixed at every width, so the marks stay a scannable column.",
    ],
    interaction: [
      {
        trigger: "Click a row backed by a Google file",
        result:
          "It opens as its own tab inside this panel rather than in a new browser tab, and stays open behind Team and Key context while the reader moves around.",
      },
      {
        trigger: "Click any other row",
        result:
          "It opens in a new tab. A Chat space and a calendar invite both refuse to be framed, so framing them would be a permanently blank rectangle.",
      },
      {
        trigger: "Read a space you are not on the team of",
        result:
          "Chats and meetings you are not in are gone from the list rather than greyed. A greyed row still reports that the meeting exists, which is the leak. Documents stay: those are open to anyone who can see the space.",
      },
      {
        trigger: "Read a section that is empty, as someone who cannot add to it",
        result:
          "The section is dropped. For a reader who cannot fill it, an empty Meetings section is only the news that this team meets somewhere they are not invited.",
      },
      {
        trigger: "Click an empty section's row, as someone who can add",
        result:
          "The whole row is the control, and it opens the add flow for that one category.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Reaches one stop per row: the title itself, which is the link or the button. The rest of the row is a stretched hit area, not a second stop." },
        { keys: "Enter", result: "Opens the row: in the panel for a framed file, in a new tab for everything else." },
        { keys: "Tab, on an empty section", result: "Reaches the whole empty row as a single button, which draws a focus ring." },
      ],
      focus: [
        "The empty row's ring is drawn on the row, not on the mark, so the whole control is outlined rather than the glyph inside it.",
      ],
      semantics: [
        "Each section is a real list, so a listener is told how many rows it holds.",
        "The link wraps the TITLE rather than the row, so the accessible name is the document's name instead of the word link.",
        "The greyed provider mark on an empty row is hidden from the accessibility tree. It teaches by sight only, and the row's action copy carries the same information in words.",
      ],
      gaps: [
        "A row that opens a new tab and a row that opens in the panel are announced identically. Neither carries a hint about where it is about to go, and the new-tab links have no warning at all.",
        "The empty row's mark lifts on hover but not on focus. The focus ring covers the state, so the two paths acknowledge the reader differently.",
        "Filtering is silent by design, and so is the whole tab disappearing. Neither the withheld rows nor the missing tab is announced. That is the specification, but it means a listener cannot tell an empty space from a restricted one.",
      ],
    },
    implementation: [
      "One resolver answers both the tab body and the header pills' counts, so a pill can never promise a row the panel behind it withholds.",
      "The audience gate is narrower than the tab's name suggests. Only chats and meetings carry an audience; a row without one is visible to anyone who can see the space, which is every document and every group. A stranger does not see nothing.",
      "Two capabilities, both `?? false`. One decides whether the reader can be named on a chat or meeting invite at all; the other decides whether empty sections survive. An absent permission set is the stranger's answer, not the admin's.",
      "The whole-tab `null` is the SECOND lock. The shell drops the tab first; this is the backstop for a caller that forgets, and it needs every section to come back empty.",
      "A caller's `entries` win over the seed per section, INCLUDING an empty array, which is how a space says this category is genuinely empty.",
      "Seeded documents deal REAL Drive files from `src/lib/drive-files.ts` and are named by the file verbatim, because Google draws that same name inside the frame one hairline away. A row named after the space had nowhere to go.",
      "Whether a row frames or leaves is decided by `parseFileUrl` from the doc-provider registry, not by a list of hosts here. The day an Office plugin registers, Word documents start opening in place with no second branch.",
      "A row passes `href` OR `onSelect`, never both. Each stretches its own overlay across the cell and the later one in the DOM eats the other's clicks.",
      "The 0.8 mark scale is an ink budget, not a size: at 36px the brand tiles carry more mark than a quiet list row wants, and the plate stays the same box.",
      "Row audiences read the SECOND bit of the seed hash. The low bit is additive for a fixed suffix, so a plain `% 2` correlated with the flip deciding whether a space has a meeting at all, and every meeting on the reader's own teams came out hidden.",
    ],
  },
  "right-panel/personal-memory-tab": {
    summary:
      "The tool choices kept on this device, drawn as the Tools on this device section of the Memory tab.",
    usage: {
      use: [
        "The personalOnly Memory specimen places Search and browser-local Tools on this device before About you. Current product callers use workspace or artifact tab sets; `PersonalMemoryTab` wraps the tools only for this specimen.",
        "Recording how agents should behave for this person, once, in prose every agent reads before it answers.",
        "Setting the app-wide default coding harness, model and effort rung.",
      ],
      avoid: [
        "Anything about a space. Who is here and what to read are `right-panel/team-tab` and `right-panel/key-context-tab`.",
        "Switching harness for one conversation. That is the chat composer's own harness section, which keeps its menu open across all three moves; this one commits a default and closes.",
        "Feeding it state from a parent. It reads the person's own store, and a second writer is how a saved note gets silently overwritten.",
      ],
    },
    placement: [
      "The harness row LEADS the tool list, ahead of the catalog's own order. Design and Writing each name where one kind of work goes; the harness names who answers you in every chat, before either of those comes up.",
      "The note's Edit, Cancel and Save ride the section heading rather than sitting under the text, so the block below can swap between prose and a field without the controls moving.",
    ],
    responsive: [
      "Both sections take the panel's width. The note's editor is a fixed-height monospace field, and each tool row truncates its subtitle rather than wrapping onto a second line.",
    ],
    interaction: [
      {
        trigger: "Edit, on the note",
        result:
          "The same block becomes a text field in place. The heading does not move and the section does not change height class. Save writes it to this browser; Cancel discards the draft.",
      },
      {
        trigger: "Open a tool row's menu",
        result:
          "One menu carries both verbs: the list of tools to choose from, and a quiet per-option control that opens the setup field for that specific tool. Any option can be re-pointed without first switching to it.",
      },
      {
        trigger: "Open a second row's menu while one is open",
        result:
          "The first dismisses and the second opens on the same click. The menus are non-modal precisely so that one gesture does both.",
      },
      {
        trigger: "Remove a tool's address",
        result:
          "That row's tile greys out and its subtitle reads Not set up. A removed setup stays removed: the shipped sample address is seed data, not a permanent fallback.",
      },
      {
        trigger: "Change the harness in the chat composer instead",
        result:
          "This row repaints in the same frame. Both read the same seam, so the panel is never a stale second copy of the choice.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Reaches the note's Edit, then each tool row's actions button. The rows themselves are not stops: they have no destination." },
        { keys: "Tab, in edit mode", result: "Reaches Cancel and Save on the heading, then the field. The field is labelled Working preferences." },
        { keys: "Enter / Space, on a row's button", result: "Opens that row's menu. Arrow keys walk the tool names, Enter selects one, Escape closes and returns focus to the button." },
      ],
      focus: [
        "Focus returns to the row's own trigger when its menu closes; that is the menu primitive's behaviour and nothing here overrides it.",
        "The selected tool's check mark keeps its seat whether or not it is drawn, so walking the list does not shift the names under the highlight.",
      ],
      semantics: [
        "The note renders as headings and bullets parsed from its markdown, a tier below the section's own eyebrow heading, so the panel does not say How I work twice at the same level.",
        "Each row's button is named for the row it belongs to rather than reading as a bare More, and every tool tile is hidden from the accessibility tree, because the tool's name is already in the subtitle.",
      ],
      gaps: [
        "The per-option setup control is effectively pointer-only. It lives inside a menu item, and the menu's own focus moves between ITEMS, so a keyboard reader landing on a tool gets choose rather than re-point.",
        "Nothing announces a save. The note swaps back to read mode and a tool's subtitle changes with no live region between the two.",
        "Nothing says the memory is local to this browser. A reader has no way to learn that the note they just wrote does not travel with them.",
      ],
    },
    implementation: [
      "It takes NO props. The tab subscribes to the personal-memory store through `useSyncExternalStore` and renders whatever is in it, so a /ds specimen cannot drive its states. Writing to that store would be writing to the visitor's own data.",
      "The store is localStorage under one key for one fixed user, and it is deliberately outside the bundled-prefs seam.",
      "WHICH harness is selected is not in that store. It travels with a model and an effort rung, so the harness seam owns it and this row reads it straight from there; the same subscription relays both, which is why a switch in the composer repaints this row immediately.",
      "A fresh profile is CONFIGURED, not empty: every option that HAS an address copies its sample into the store on read. That is why Not set up is not the default state, and why reaching it means clearing a setup rather than starting fresh. Claude Code and Codex have no address to hold, because they carry their own credentials and are found on PATH, so their row ends a clause early, their tile is never greyed, and the per-option “…” is not drawn for them at all.",
      "Reading order is set here; the catalog keeps its own order because it is the data of record and a category's first option is what a fresh profile selects.",
      "The tool tile reads both halves of its face from `src/lib/glyph-plate.ts` and declares neither a fill nor a radius. It used to hand-copy the radius and sit a grey rung lower, and drifted the moment either changed; `npm run verify:glyph-plate` is the gate.",
      "The setup modal is mounted HERE, latched open so it keeps its exit animation, because the menu it is opened from is dropdown content that unmounts the instant an item is selected. Getting a harness running on this Mac is not a modal at all any more: it is `chat/harness-local-setup`, a rung inside that same menu.",
      "Setup is opened for ONE option, never for a category, so Remove clears that tool's address rather than whichever tool happens to be selected when the modal closes.",
      "The note is parsed by this file rather than by the chat answer renderer. That one is set at chat scale and would tower over a 420px panel whose body text is 14px.",
    ],
    dependencies: [
      {
        name: "radix-ui: DropdownMenu, Tooltip (through the app's menu and tooltip wrappers)",
        href: "https://www.radix-ui.com/primitives/docs/components/dropdown-menu",
        role: "the tool menus, their roving focus and their close-on-select. `modal={false}` is this repo's and is load-bearing: a modal menu makes the body pointer-dead, so clicking a second row's trigger would only dismiss the first.",
      },
    ],
  },
  "right-panel/team-roster-row": {
    summary:
      "A person’s photo, name, role, and access level.",
    usage: {
      use: [
        "Rows of the Team tab's single Team members section.",
        "Anywhere a person row needs a per-person action or the Admin label.",
      ],
      avoid: [
        "A document, a group, a chat or a tool. Those have no admin and no chat address; render the plain row from `right-panel/people-list` instead.",
        "Working out whether this person is an admin. The row tags who it is told to tag, and that question is answered upstream, because a folder grant is about the whole spine rather than about this one row.",
        "Deciding whether the viewer may remove people. That is one capability resolved once by the tab, and the row only reads it.",
      ],
    },
    placement: [
      "The Admin label sits at the trailing edge, OUTBOARD of the actions. The labels then stack into one scannable column instead of landing at a different x on every row, and the hover-only menu is the thing that moves rather than the one persistent mark.",
      "The label is never inline after the name. There it would be clipped by the same truncation that clips a long name.",
      "The menu opens aligned to the row's trailing edge. It contains Leave project for your own account or Remove from project for another member; unavailable actions are disabled.",
    ],
    responsive: [
      "The name truncates; the Admin label does not, because it is a sibling of the title rather than part of it.",
    ],
    interaction: [
      {
        trigger: "Hover, focus or open the menu",
        result:
          "The actions button follows the shared reveal contract in `ui/list-row`. What this row adds is the Admin label, which is always lit and sits outside the revealed cluster.",
      },
      {
        trigger: "Show the row to someone who cannot remove people",
        result:
          "The destructive item is not in the menu. Its absence IS the gate: a viewer is never shown a control that exists only to tell them no.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Reaches the face first, which is its own stop and opens the profile card on arrival, then the actions button." },
        { keys: "Enter / Space", result: "Opens the menu. Arrow keys walk it, Enter activates, Escape closes it and returns focus to the button." },
      ],
      semantics: [
        "The trigger is named for the person, so a listener hears whose menu it is instead of a column of identical More buttons.",
        "The menu is text only, three labels that already say what they do, and the removal carries the destructive register rather than a warning icon.",
        "The Admin label is plain text on the row. It is uppercased by style, not by content, so it is announced as written.",
      ],
      gaps: [
        "Removal has no confirmation step and no live region. The menu closes, the caller acts, and nothing is announced.",
        "Both menu links open in a new tab with no hint that they will.",
      ],
    },
    implementation: [
      "It is the shared person row plus exactly two things: the tag and the menu. It lives beside the list rather than inside it because Key context renders the same row with neither.",
      "The tag's corners are a LITERAL radius at half the chip's height, not `rounded-full`. At a 9999px radius the used corner clamps to half the box on both axes, so the squircle spans the full width and the ends flatten into a lozenge. The radius ramp is a container ramp that floors at 8 and disclaims geometry this small.",
      "The menu component is module-private and threads no open prop, so the /ds convention of driving an overlay through a prop cannot mount its content. A forced hover reveals the button and nothing more.",
      "Two different gates with two different answers: an absent capability DROPS the removal, while an absent handler LEAVES it. There is no roster backend, and hiding a control the viewer is allowed to use would misreport their privileges.",
      "Profile and chat addresses are derived from the unixname when the directory knew the person and from a name-shaped fallback when it did not, the same seam the row's email uses. There is no directory service behind the panel.",
      "The tag opts OUT of the row's reveal contract while the menu opts in. A tag reports state and hiding state is hiding information; a menu is an affordance and belongs out of the way until the row is under the cursor.",
    ],
    dependencies: [
      {
        name: "radix-ui: DropdownMenu, Tooltip (through the app's menu and tooltip wrappers)",
        href: "https://www.radix-ui.com/primitives/docs/components/dropdown-menu",
        role: "the menu, its focus handling and its dismissal, plus the trigger's tooltip. The per-person accessible name, the gating of the destructive item and the reveal contract are this repo's.",
      },
    ],
  },
  "right-panel/people-list": {
    summary:
      "Shared headings, rows, and empty views for panel lists.",
    usage: {
      use: [
        "Any list inside the right panel: people, documents, chats, meetings, preferred tools.",
        "A section with nothing in it yet: the empty row keeps the heading and greys the section's OWN mark, in the exact seat the real one will land in.",
        "A whole tab with nothing in it: the panel-level state, with teaching rows carrying their real marks so the reader learns the actual vocabulary before any of it exists.",
      ],
      avoid: [
        "A list outside the panel. This is the access-roster cell tuned to the panel's padding and its hover bleed; elsewhere build on `ui/cell`, which is the same anatomy without this skin.",
        "A section whose populated rows are thumbnails or cards. The greyed provider mark only teaches when the real row HAS a mark; a card surface wants the dashed empty cell instead.",
        "A tag folded into the title. Pass it as the row's own tag, or the truncation that clips a long name will clip the label the reader is scanning for.",
      ],
    },
    placement: [
      "The list is inset 8px past its section on both sides, which is what lets a row's hover wash bleed to the panel's padding rather than stopping at the text edge.",
      "Two different gaps, two different variables: heading to list is the within-section beat, section to section is the tab's own. Both are tunable live from the Right panel control folder.",
      "The trailing add-on seats the tag outboard and the actions inboard of it, so the persistent thing keeps its x while the revealed thing is what moves.",
    ],
    responsive: [
      "Title and subtitle each truncate to one line at any panel width; the leading mark is a fixed 36px box, so the marks stay a column no matter how narrow the panel gets.",
      "An empty section's description clamps to two lines when the row is a control, and is left to wrap when it is not. The control has an action line above it competing for the same height.",
    ],
    interaction: [
      {
        trigger: "Click anywhere on a row that has a destination",
        result:
          "The row opens, not just its title. The link wraps the title for the accessible name and then stretches its hit area over the whole cell, so the row-wide highlight is honest about what is clickable.",
      },
      {
        trigger: "Click a row's trailing control instead",
        result:
          "The control wins. The trailing cluster is layered above the stretched overlay, so it takes its own clicks rather than opening the row.",
      },
      {
        trigger: "Hover or focus a person's face",
        result:
          "Their profile card opens. The trigger is the FACE and never the row, so the card cannot jump when the row's width changes.",
      },
      {
        trigger: "Hover an empty section's row",
        result:
          "The greyed mark lifts from 45% to 70% opacity, the row admitting that it is a control rather than a caption.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Reaches the face, then the title when the row has a destination, then anything in the trailing cluster. A plain row with no destination has only the face." },
        { keys: "Enter, on a title", result: "Opens the row: in place for a framed file, in a new tab for a link." },
        { keys: "Tab, on an empty actionable row", result: "Reaches the whole row as one button and draws a ring around it." },
      ],
      focus: [
        "The empty row's ring is drawn on the row rather than on the glyph, so the outline matches the hit area.",
      ],
      semantics: [
        "A section's rows are a real list of list items, so a listener is told how many there are.",
        "When a row has a destination the link wraps the TITLE, so its accessible name is the row's name rather than the word link.",
        "The greyed mark on an empty row is hidden from the accessibility tree; the action copy beside it carries the same information in words.",
      ],
      gaps: [
        "A person's face is marked as a button and made a tab stop, but nothing handles Enter or Space on it. The profile card opens on FOCUS, so the keyboard route works by accident of the primitive. A listener is told button about a control that never activates.",
        "The read-only empty row is a plain block with no role. Nothing tells a listener it is standing where a list would be; only the sentence says so.",
        "The panel-level empty state opens on a heading whose level is not tied to anything around it, so the panel's outline can jump a rung between a populated tab and an empty one.",
      ],
    },
    implementation: [
      "`leading` is a NODE, not an icon-or-member union. That single decision is why the two tabs scan as one panel: the row does not know an avatar from a source glyph.",
      "`href` and `onSelect` are mutually exclusive and it is a contract rather than a type. Both stack their own full-cell overlay, and the later one in the DOM silently eats the other's clicks. It is not expressible as a union without breaking every existing call site's inline props.",
      "The `onSelect` title is `inline`, not the button default of inline-block, and left-aligned. An inline-block inside the truncating paragraph gets CLIPPED at the row's edge instead of ellipsed, so a long title would end mid-word one row below a title that ended in an ellipsis.",
      "The reveal contract sits on the ACTIONS, not on the region, which is what lets one row pair a persistent tag with a hover-only cluster.",
      "The row composes the shared Cell primitive with the People variant at size 52. The primitive owns structure while the enclosing surface owns appearance.",
      "A person row's second line defaults to the job title and falls back to a derived address only for someone the directory does not know. The address is still one hover away on the profile card.",
      "The empty row takes an `iconRef` rather than letting the caller wrap its icon, so a flying pile clone carries the grey the row is ACTUALLY wearing.",
      "The deterministic seeding both tabs share is exported from this file. Every generated value is a pure function of the space's id, which is what keeps server and client renders identical.",
      "The staged reveal runs in three tiers (heading, then title and tag, then subtitle) and no-ops entirely without a provider above it, so a list outside the panel costs nothing for it.",
      "Nothing here reorders. The order is the roster resolver's answer, so there is no drag on this surface at all and no library to look for.",
      "Two exported empty treatments, not one: `PanelSectionEmpty` is the row inside a section and `PanelEmptyState` is the whole-tab state. Reaching for the row four times in a row is what the tab-level state exists to replace.",
    ],
  },
  "right-panel/invite-empty-state": {
    summary:
      "An invitation to add the first team members.",
    usage: {
      use: [
        "The Team tab's member section when the roster has nobody in it.",
        "Saying why it is empty in terms the reader can act on. Nobody has joined yet, and everyone here is already a driver, are different facts and get different sentences.",
        "A space with nobody at all, where this state carries the invite button and the section heading gives it up.",
      ],
      avoid: [
        "A section waiting for a document or a link. That is the empty row on `right-panel/people-list`, whose greyed mark is the row the thing will become. The illustration here is people-shaped on purpose.",
        "An empty roster. The Team members section draws this illustration inside its own empty lockup, alongside the header Invite, rather than a panel-level placeholder.",
        "A section that has content but needs an add control. The Invite affordance rides the section heading in that case; this state exists for the empty half.",
      ],
    },
    placement: [
      "A centred column: the seats, then the two lines of copy, then the button.",
      "The seats lean on each other like a real facepile. The two behind are the roster's own 36px avatar size and are pushed under the front seat, which is a step larger so the invite glyph reads as the near face rather than as a badge pinned to one.",
      "The seats are filled with the panel's card surface rather than left transparent, so they occlude each other instead of showing the neighbour's dashes straight through.",
    ],
    responsive: [
      "The copy column is capped at a fixed measure and centred, so widening the panel adds margin rather than line length. Nothing restacks and there is no breakpoint: the panel's width is a drag, not a viewport.",
    ],
    accessibility: {
      semantics: [
        "The whole illustration is hidden from the accessibility tree. The seats carry nothing the two lines of copy do not already say.",
        "Invite members is a real button with a visible label, not an icon or a whole-row press target.",
      ],
      gaps: [
        "Both lines are paragraphs, not headings. This state does not appear in a headings list, so a listener reaches it only through the section's own eyebrow above it.",
        "For a viewer who may not invite, the button is simply absent and nothing says why. The state reads as complete rather than as restricted.",
      ],
    },
    implementation: [
      "Each seat is a `DashedFrame` at `radius={size / 2}`. The frame clamps its corner radius to half the side, so that one number gives a true circle out of the same dash the stage cards and memory slots already use.",
      "The CTA is DROPPED when `onInvite` is absent, never disabled. The missing handler is the permission gate, and the tab decides it from `invitePeople`.",
      "`description` is required and always rendered, including to a viewer who cannot act on it. The section still has to teach what it is for.",
      "Presentational and store-free. It reads nothing and can be dropped into any box for a specimen.",
    ],
  },
  "right-panel/join-requests-section": {
    summary:
      "Requests to join, with actions to approve or decline.",
    usage: {
      use: [
        "The top of the Team tab, for an admin, whenever there is at least one pending ask.",
        "Both kinds of ask in one queue, with the heading telling the reader which kinds are in it.",
        "A space with nobody on it, where answering an ask is the only thing on the tab an admin can actually do.",
      ],
      avoid: [
        "People who are already here. That is the roster on `right-panel/team-tab`, whose rows carry job titles rather than asks.",
        "Reading one person in depth before deciding. Their photo opens the profile card from `right-panel/people-list`; this row shows only the ask.",
        "Deciding who may see it. The permission is answered upstream by the Team tab, which hands this section an empty queue for anyone who cannot review, and drops it entirely when the queue is empty.",
      ],
    },
    placement: [
      "Above the roster AND above the roster's empty state. An unanswered ask outranks a list of names, and a decision queue parked under two full lists is a queue nobody works.",
      "Approve and Decline sit in the row's trailing slot and stay lit at rest. Roster rows hide their actions until hover; here the buttons ARE the row's purpose, so hiding them would hide the point.",
    ],
    responsive: [
      "The name and the ask truncate; the two buttons never shrink. At the panel's 320px floor a long note ellipses rather than pushing Approve off the row.",
    ],
    interaction: [
      {
        trigger: "One request in the queue is a request to READ rather than to join",
        result:
          "The heading widens to Access requests for the whole queue. Approving the two grants different things, so the narrow label would be a lie about at least one row.",
      },
      {
        trigger: "A request arrives with no note",
        result:
          "The second line falls back to what was asked and the calendar day it was asked on, rather than leaving the row's subtitle empty.",
      },
      {
        trigger: "Press Approve or Decline with no handler wired",
        result:
          "Nothing happens. There is no access backend yet, and the buttons stay put: a decision queue with its controls removed is not a queue.",
      },
      {
        trigger: "Hover or focus a person's photo",
        result:
          "Their profile card opens, anchored on the face so it does not jump when the row's width changes.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Three stops per row in reading order: the photo, then Approve, then Decline." },
        { keys: "Tab, on the photo", result: "Opens the profile card, so the person behind the ask is reachable without a pointer." },
        { keys: "Space / Enter", result: "Presses the focused button." },
      ],
      semantics: [
        "The queue is a labelled section with an eyebrow heading and a real list, so its length is announced before the rows are walked.",
        "The photo is exposed as a button labelled with the person's name plus profile.",
        "The row's second line is the ask itself. A job title is what this row would normally carry, and it is deliberately displaced. What the reader is deciding on is the request.",
      ],
      gaps: [
        "Approve and Decline are labelled Approve and Decline and nothing else. Walking the buttons of a three-request queue is six identically named stops, and only the reading order says whose ask each pair belongs to.",
        "Answering a request announces nothing. There is no live region; the row simply leaves when the caller removes it.",
        "A request whose person cannot be resolved renders no row at all, silently. The heading still counts it as being in the queue.",
      ],
    },
    implementation: [
      "The heading is derived: Join requests only when EVERY request is a join, otherwise Access requests. There is no title prop.",
      "The date is formatted in UTC with the year dropped, deliberately. The panel renders on the server too, and a relative time computed from the clock disagrees across that boundary. This way the same string is read everywhere, including in a capture.",
      "Rows are wrapped in the panel's row-index provider like the roster below them, or this section would flash on as a block while the list under it rippled.",
      "The section assumes a non-empty queue. Both gates live in the Team tab: may this viewer review, and is there anything to review. The first is `reviewJoinRequests` from the resolved permission set, asked upstream and never here.",
      "Approve and Decline take no reveal-on-hover treatment. That contract is opt-in per row and is not opted into here.",
    ],
  },
  "right-panel/version-history": {
    summary:
      "Saved versions of an artifact, newest first.",
    usage: {
      use: [
        "The Version history tab of the right panel.",
        "Any embedded list of an artifact's revisions where the surrounding surface already supplies the heading, the padding and the scroller.",
        "Previewing a past revision: pass the selected id in and the row wears the blue treatment and the Preview only badge.",
      ],
      avoid: [
        "The artifact's status, owner and freshness. That is `project-details/artifact-meta`, which the details footer already carries. This list is saved revisions and nothing else.",
        "Offering a revert. Selecting a row previews a snapshot; there is no write path here, and the badge on the row says so.",
        "A drawer or page of its own. It renders no header, padding or scroll box, which is exactly why it exists separately from the drawer version.",
      ],
    },
    placement: [
      "A rail runs down the full list with each revision's dot sitting on it, inset top and bottom so it stops short of the first and last dots.",
      "The intro line is the only chrome; the panel tab above already says what the list is.",
    ],
    responsive: [
      "The label row wraps, so a long revision name and its status eyebrow restack rather than collide at the panel's 320px floor.",
      "Everything else takes its width from the parent. There is no minimum of its own.",
    ],
    interaction: [
      {
        trigger: "Press a revision",
        result:
          "That revision is previewed. The row takes a blue wash and a Preview only badge, and the panel moves to the Details tab where the snapshot actually is.",
      },
      {
        trigger: "Press the current revision",
        result:
          "The preview clears and the panel returns to the live artifact. There is no separate exit inside the list.",
      },
      {
        trigger: "Hover the photo in a byline",
        result:
          "That person's profile card opens, anchored on the photo. The photo and only the photo: the rest of the row is the revision's own control.",
      },
      {
        trigger: "A list that is only a record",
        result:
          "Rows do not press, do not focus and never latch Viewing. A design surface has one static prototype preview and no per-version build behind it, so a row that latched there would be captioning a preview of the current design.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "One stop per revision, in list order. A non-selectable list has no stops at all." },
        { keys: "Space / Enter", result: "Previews the focused revision, or clears the preview when it is the current one." },
      ],
      focus: [
        "The row button takes a plain two-pixel ring at full strength. It is the row's only focus treatment, which is why it carries no alpha.",
      ],
      semantics: [
        "The revisions are an ordered list, so their number and order are announced.",
        "Each row reports its pressed state, and the visible Current and Viewing eyebrows sit inside the button, so the state is read as part of the row rather than only painted.",
        "The dots are decorative and hidden. The eyebrow beside them carries the same fact in words.",
        "The author's photo is labelled with their name.",
      ],
      gaps: [
        "The author's profile card is pointer-only. The photo takes no role and no tab stop on purpose: on a selectable row the whole entry is already a button, and a second one nested inside it would be its own keyboard trap. The trade is that the profile is unreachable by keyboard.",
        "Nothing announces that the preview changed. Pressing a row swaps the body in another tab, and only the row's own pressed state reports it.",
        "With no selection the CURRENT row already reads as pressed, so the pressed state alone does not distinguish resting from previewing.",
      ],
    },
    implementation: [
      "The whole list is derived deterministically from the card id and its pod team. The same artifact always shows the same people, summaries and relative times. The view fetches nothing and there is no version store behind it.",
      "There are THREE row treatments, not two: current, selected-historical, and plain. With no selection the current row resolves as selected, which is why a resting list already paints one filled row.",
      "`selectable={false}` swaps each row's button for a plain container: no press, no selected state, nothing to reset. The panel sets it from the same predicate that decides whether the artifact has a Details tab, so a revision can never be sent to a page that is not there.",
      "The hover wash is authored only on the unselected treatment. A selected row deliberately has no hover branch.",
      "It supplies no padding and no scroller. The panel's body owns both, and the drawer version of this list is a separate component for exactly that reason.",
    ],
  },

  // ── Readers ───────────────────────────────────────────────────────────
  "right-panel/card-reader": {
    summary:
      "An artifact and the conversation about it.",
    usage: {
      use: [
        "The full reading of one artifact, plus the conversation about it directly underneath.",
      ],
      avoid: [
        "Anything that needs to be modal. It fills the content canvas and leaves the left panel live on purpose.",
        "Showing an artifact inside a list. That is the canvas tile's job; this is the destination it opens into.",
      ],
    },
    placement: [
      "It sits inside the canvas's own measured edges rather than the window's. That is what keeps the left panel visible and the reader inside the same rounded surface as the normal canvas.",
      "Internally it is a horizontal row: the content column, then the right panel flush to the window edge. Opening the panel shrinks the column, header included, rather than overlaying it.",
    ],
    interaction: [
      {
        trigger: "Scroll the artifact out of view",
        result:
          "The shell raises the top-right floating context card. A zero-height sentinel below the artifact is compared against the reader's top edge on scroll and resize. It is not an IntersectionObserver, because the reader lives in a fixed, transformed subtree where IO's root bounds are unreliable.",
      },
      {
        trigger: "Send a message about the artifact",
        result:
          "The body and veil fade, the scroll eases home so the preview anchor is in view, and the artifact morphs into the corner card. The reader stays mounted 700ms after that so the travelling card keeps a source for the whole flight.",
      },
      {
        trigger: "Open an artifact that already has a conversation",
        result:
          "It opens at the top, on the artifact. Follow-scroll arms only once the reader adds a message in this session, so a prior thread does not jump you to the bottom.",
      },
      {
        trigger: "Click the background",
        result:
          "Nothing. The content column and right panel fully cover the root, so a backdrop handler never fired and was removed. Escape closes; browser Back closes through the shell's history sync.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Escape", result: "Closes the reader, whether or not the right panel is docked beside it. It used to take the panel first and the reader on a second press, which made one key mean two things depending on a state you were not looking at." },
      ],
      semantics: [
        "`role=\"dialog\"` named with the artifact's title, so the region is announced as what it is showing.",
        "Not `aria-modal`, and no focus trap. The left nav stays interactive by design; this is a non-modal detail view and claiming modality would be inaccurate.",
      ],
      gaps: [
        "Opening does not move focus into the reader and closing does not return it to the card. A keyboard reader gets a new full-screen surface with their focus still behind it, and Escape is the only thing that knows the reader is there.",
      ],
    },
    implementation: [
      "The root takes the four measured canvas insets (`--canvas-left/top/right/bottom`), never the viewport's, which is what keeps it inside the canvas surface rather than over it.",
      "The inline thread is bound to `artifactChatThreadId(item)`, the same id the floating composer writes to. That is the one thing keeping the conversation under the artifact and the bar at the bottom on the same thread.",
      "The seeded assistant intro is filtered out of the entries. The artifact above already establishes the subject, so the greeting bubble is redundant the moment a real conversation exists.",
      "Open a card through the shell's path rather than passing `item` directly. `dockArtifactChat` at project-shell.tsx:1554 is what decides a docking artifact opens as a chat instead, and it can only decide that from above the doors.",
      "`sourceLayout` arms the hero morph. Pass the card side's real measured box; an armed morph whose source never existed leaves a partnerless `layoutId`, which pops instead of travelling.",
      "`opensAsDesignSurface` has one owner and no caller here. Nothing in the app sends the reader such a card, the phone frame and its controls left with the design, and a new caller would be re-deriving a fact that is already answered.",
    ],
    dependencies: [
      {
        name: "motion: AnimatePresence and shared layout",
        href: "https://motion.dev/docs/react-animate-presence",
        role: "runs the open, the close and the hero morphs. The exit choreography belongs to this repo: the root stays opaque through a hero morph while the veil, header and body each fade on their own channel, because a root fade would multiply against Motion's crossfade and dip the hero below opacity 1 mid-flight.",
      },
    ],
  },
  "right-panel/reader-reveal": {
    summary:
      "Reveals content after the artifact finishes opening.",
    usage: {
      use: [
        "Fullscreen-only content in the reader, meaning anything with no card counterpart: back buttons, toolbars, body copy.",
      ],
      avoid: [
        "Content that does have a card counterpart. That should morph, and a shared element inside a fade has its opacity multiplied against the crossfade.",
      ],
    },
    interaction: [
      {
        trigger: "Open a card into the reader",
        result:
          "Nothing here moves. The container expands, the shared elements travel, and only then does this content fade in exactly where it will rest.",
      },
      {
        trigger: "Arrive from a left-panel page switch",
        result:
          "The fade is skipped entirely. There was no container expand to wait out, so the content is just the new page and belongs on frame one.",
      },
      {
        trigger: "Reduced motion",
        result:
          "A plain `div`. The branch is frozen at mount because it changes the element type, and swapping types mid-flight would remount the subtree.",
      },
    ],
    implementation: [
      "`order` buys 25ms per step and nothing else. It is a focal-point stagger in time, never in space.",
      "Exit is 0.16s, faster than the entrance, so closing does not linger over the card morphing back to its slot.",
      "`ReaderReadyProvider` is the gate. Content reveals when the container reports settled, not on a timer that hopes it has.",
    ],
  },
  "right-panel/artifact-view": {
  summary: "The content of the selected artifact tab.",
  usage: {
    use: [
      "Show an artifact document, version history, static prototype image, or connected file."
    ],
    avoid: [
      "Recreating a retired screen-map or automated design-review surface."
    ]
  },
  placement: [
    "The document body leads; artifact metadata follows below it. The static phone frame sits within the panel content area."
  ],
  interaction: [
    {
      trigger: "Open a prototype",
      result: "Render the supplied image without starting a device connection."
    },
    {
      trigger: "Open a legacy map-only artifact",
      result: "Show its remaining artifact Details instead of selecting a retired tab."
    }
  ],
  implementation: [
    "The capability owner selects the initial tab. Prototype capability requires an actual prototype payload.",
    "The document providers retain their access checks and editor boundaries. Old review transcript blocks use the existing plain-text conversion."
  ]
},
  "right-panel/document-preview": {
    summary:
      "A small preview of a document’s title and opening sections.",
    usage: {
      use: [
        "The body of a minimized document card, and of the object card chat draws for a document it just wrote.",
        "Anywhere a card should show what a document SAYS without the reader opening it. The fade at the bottom is the signal that there is more.",
      ],
      avoid: [
        "The whole document. The reader's body is `right-panel/document-renderer`. This stops at twelve blocks and there is nothing to scroll to the rest.",
        "A written summary of the document. A thumbnail of the real thing cannot drift; a separate blurb eventually does.",
      ],
    },
    placement: [
      "It needs a height-bounded flex column. It fills the height it is given and clips; in an auto-height box it grows to all twelve blocks and the bottom fade lands past the content instead of on it.",
      "The fade is a mask over the bottom 28% of the box, not a gradient overlay. It fades to transparent rather than to a colour it would have to guess, so it works on any card fill.",
    ],
    responsive: [
      "It has no width of its own and no breakpoint. It takes the card's width, and the type takes the card's preview text role, so the thumbnail rescales with the type scale rather than with the viewport.",
      "Every block sizes in `em` off that one base, so the hierarchy holds its proportions at any card size.",
    ],
    interaction: [
      {
        trigger: "Hover a link-coloured run",
        result:
          "Nothing. Runs that carry a URL are painted in the link colour and are plain text, so the whole thumbnail stays one target for the card behind it.",
      },
    ],
    accessibility: {
      focus: [
        "Nothing inside is focusable, which is the point: the card around it is the single tab stop and the thumbnail never adds one.",
      ],
      semantics: [
        "Every heading level is drawn as a paragraph. A thumbnail is not an outline, and real headings here would inject a second, competing outline into whatever page the card sits on.",
        "Bullets, numbered items, tasks and the table are real lists and a real table with a header row, so the structure that is read matches the structure that is drawn.",
        "The bullet dots, the checkbox squares, the list numerals, and the plates standing in for images and figures are all hidden. None of them carries anything the text does not.",
      ],
      gaps: [
        "The preview is a second copy of the document's opening and nothing marks it as decorative. A card with a title and a thumbnail announces both.",
        "The numerals of an ordered list are hidden as decoration and the browser's own markers are reset away, so a numbered list is announced as a list of items with no numbers.",
        "Truncation is silent. A table cut to three rows and a code block cut to four lines are read as if they were complete.",
        "A link keeps the link colour and loses the link. Someone who can see the colour is told there is one; someone who cannot is told nothing, and neither can follow it.",
      ],
    },
    implementation: [
      "The twelve-block cap is a DOM-weight cap, not a layout one. The card clips and fades whatever is left over, so raising it costs render time in a grid of cards and buys nothing visible.",
      "There is a second layer of caps inside the block draw: footnotes and comments to two items, table rows to three, code to the first four lines. Images and figures never load: a figure becomes its own tint plate and an image becomes a neutral plate, so a card grid pulls no image bytes it is about to fade out.",
      "Pass `previewToken`; do not set a font size on the container. Every block is a multiple of that one base, and that is what keeps the thumbnail on the reader's reading scale at a smaller size and live-tunable from the typography panel.",
      "It is a server component with no client directive, no state and no effects, and a card grid mounts many at once. Keep it that way.",
      "The mask is written to both `maskImage` and `WebkitMaskImage`; Safari still needs the prefixed one.",
      "Three components render the same block list on purpose: the reader's renderer, the shrunk-reader miniature, and this re-styled thumbnail. The block list is the single source; the draw is not.",
    ],
  },
  "right-panel/document-renderer": {
    summary:
      "The text, images, tables, and comments in a document.",
    usage: {
      use: [
        "A document artifact's body at reading scale, in the reader, in the right panel, or inside the task hero.",
      ],
      avoid: [
        "An agent reply. That is `chat/answer-blocks`, a different scale with a different rhythm owner.",
      ],
    },
    interaction: [
      {
        trigger: "Check a task in an interactive list",
        result:
          "The tick springs in from 0.6 and the box presses to 0.94. The state is local to this component and is not persisted anywhere. It is a prototype checkbox.",
      },
      {
        trigger: "A different artifact mounts at the same slot",
        result:
          "Done state re-seeds from the new blocks. Blocks are keyed by index, so the component is reused across artifacts and would otherwise carry the previous document's ticks.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Each interactive checkbox is its own stop. A non-interactive render has none." },
        { keys: "Space / Enter", result: "Toggles the focused checkbox." },
      ],
      semantics: [
        "The checkbox is a real `<button>` with `aria-pressed` and a label that states the action (`Mark task complete` / `Mark task incomplete`) rather than repeating the task's text.",
      ],
      gaps: [
        "List nesting does not reach assistive tech. Levels are drawn with padding and a cascading marker inside ONE flat `<ul>`/`<ol>`, so depth is decorative.",
        "Tables render with no `<caption>` and no `scope` on the header cells, so a screen reader gets a grid with no summary and no column association.",
        "Toggling a checkbox has no way out of the component. There is no callback, so the change dies with the mount and nothing else in the app can hear it.",
      ],
    },
    implementation: [
      "Inline marks compose in a fixed order: code and highlight innermost, then strike, underline, italic, bold, then link, then sup/sub, then an explicit color span. A run with several marks is one determined chain, not a guess.",
      "Markers cascade by `level % 3`: disc, hollow circle, filled square for bullets; decimal, lower-alpha, lower-roman for numbers. Ordered counters reset when a shallower item appears, and the first level-0 item honours `start`.",
      "Keep the explicit `tabIndex={0}` on the task checkbox. A `motion.button` with `whileTap` emits `tabindex` on the server and not on the client, and dropping it re-opens the SSR hydration mismatch on `/tune/doc`.",
    ],
  },
  "right-panel/google-doc-source-meta": {
    summary:
      "An imported document’s sync and access status.",
    usage: {
      use: [
        "The freshness and access state of an imported document: the caption, its tone, and the notice that replaces it when the file is gone.",
      ],
      avoid: [
        "An artifact the workspace authored. All seven statuses describe a file that lives somewhere else.",
      ],
    },
    interaction: [
      {
        trigger: "Open an artifact with an imported doc",
        result:
          "One freshness check fires for it, in a layout effect so `checking` is set before first paint rather than flashing in after it.",
      },
      {
        trigger: "A sync lands",
        result:
          "The caption flashes `Updated just now` in green for 2.6s, or `Up to date` for 1.8s after an 80ms delay. The delay is there so a check that resolves instantly does not strobe.",
      },
      {
        trigger: "Access has been revoked",
        result:
          "The status line is replaced by a coral notice with a request-access route, not decorated. A file you cannot open has no freshness to report.",
      },
    ],
    accessibility: {
      semantics: [
        "Every tone carries its words. The four tones are a hairline at 30%, a wash at 10% and text mixed 70% toward the foreground: one recipe, so tone never becomes the only signal.",
      ],
    },
    implementation: [
      "It re-reads the card through the artifact store rather than trusting its prop, so a sync that lands while the parent holds a stale snapshot still shows.",
      "`CHECKING_BLOCK_MS` is 60s. A persisted `checking` older than that is treated as abandoned, which is what lets the next open retry instead of spinning forever.",
    ],
  },
  "right-panel/panel-doc-lifecycle": {
    summary:
      "Keeps recently opened documents ready while preserving every tab.",
    usage: {
      use: [
        "Deciding which of the panel's open files are mounted, every time that list or the seated tab changes.",
        "Recording that the reader just looked at a file, so the one that gets unloaded is the one they have not touched in longest.",
        "Any panel that keeps several heavy embedded documents open at once and cannot afford to run them all.",
      ],
      avoid: [
        "Deciding which tabs the strip draws. That list belongs to the shell and the strip is `right-panel/panel-header`; the whole point here is that the two questions have different answers.",
        "Ranking files from another space. The panel filters to the space it is in before asking, so this only ever sees what is on screen.",
        "Budgeting anything that is not a framed file. Team and Key context are not documents, and seating one of them evicts nothing.",
      ],
    },
    interaction: [
      {
        trigger: "Click back to a file that is still loaded",
        result:
          "It is there instantly, at the scroll position you left, still in the same editing session. Nothing reloads.",
      },
      {
        trigger: "Click back to a file that was unloaded",
        result:
          "The editor loads from scratch. The tab looked exactly like the loaded ones before you clicked it, which is deliberate: your list of open work is never shortened by a memory decision you did not make.",
      },
      {
        trigger: "Step out to Team or Key context and back",
        result:
          "Nothing was unloaded. Looking at the roster beside a document has never been a reason to throw the document away.",
      },
      {
        trigger: "Close one tab while a fourth file is unloaded",
        result:
          "The list drops back under the cap and the unloaded file is mounted again. It is not the instant return a loaded tab gives, though: it has to load, because it was never in memory.",
      },
      {
        trigger: "Walk to another space",
        result:
          "Every frame is unloaded in one step and every tab is still there when you come back. Preserved as open, offloaded.",
      },
      {
        trigger: "Reload the browser",
        result:
          "No tabs and no files. Nothing is written to storage, so a refresh does not reopen six of yesterday's documents unasked.",
      },
    ],
    accessibility: {
      semantics: [
        "The loaded-but-not-seated files are hidden with `display:none`, which takes them out of the accessibility tree as well as off the screen. A reader with six files open is never walking six documents.",
      ],
      gaps: [
        "This module renders nothing and has no keyboard surface of its own. Everything a reader can perceive of it happens in the tab strip.",
        "An unloaded file's tab is indistinguishable from a loaded one, visually and in the accessibility tree, so nothing warns that clicking it will start a load, and nothing announces the load when it finishes.",
      ],
    },
    implementation: [
      "Pure TypeScript: two functions, no React, no store, no DOM. One stamps a seat, the other returns the subset to mount.",
      "The stamp rides ON the record rather than in a parallel order array. A second array threaded beside it would be a second answer to which file is warm, and the two could disagree.",
      "The stamp is a COUNTER supplied by the caller, not a clock, so the same sequence of clicks always produces the same ranking and tests need no frozen time.",
      "EVERY record with that Drive key is stamped, not the first match. One document can be open in two spaces, recency is a property of the document, and stamping the first would raise a copy belonging to a space that is not on screen.",
      "The same array identity comes back when the key is not open, so a seat that lands on a file from another space costs no render.",
      "The ranking, in order: the seated file's index is kept unconditionally, then records sort by last-seated descending with an unstamped record ranking as zero, and ties break toward the LATER position so a file just appended is warmer than one appended before it.",
      "The kept subset is FILTERED in the input's own order, never sorted. These become sibling elements holding live iframes, and reordering them in the DOM reparents the frames, which reloads exactly the documents the ranking was keeping warm.",
      "The budget is floored at 1, and a list already inside the cap returns unchanged before any ranking runs. That is also what un-evicts a file when a tab is closed.",
      "Three is the working set: the document, the thing it summarises, and the one you just came from. One made every tab switch a full editor reload; all of them turns eight open files into eight concurrent Google editors inside a side panel.",
      "Chrome's other discard protections (audible, form input, pending navigation) are deliberately not implemented. A Google editor autosaves, so there is no unsaved state a discard could lose.",
      "`seatWorkspacePanelTab` at project-shell.tsx:1140-1150 is the one caller of the stamp. It fires on the gesture that means the reader just looked at this file, and nothing else advances the counter.",
    ],
  },
}
