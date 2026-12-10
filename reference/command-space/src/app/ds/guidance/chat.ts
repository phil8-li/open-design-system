// Guidance for the `chat` group.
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

export const DS_GUIDANCE_CHAT: Record<string, DsComponentGuidance> = {
  "chat/answer-chart": {
    summary: "Renders measured chart data with the shared chart card.",
    usage: {
      use: [
        "Use a chart fence when the person asks for a chart and observations are available."
      ]
    },
    interaction: [
      {
        trigger: "Read or inspect a chart",
        result: "Use the same plot, legend and tooltip as ChartCard."
      },
      {
        trigger: "Narrow the conversation",
        result: "Fit the plot and keep its legend with it. Do not wrap the chart in a message bubble."
      },
      {
        trigger: "Copy or export",
        result: "Preserve category labels, series labels and exact observations."
      }
    ],
    implementation: [
      "The chart fence accepts bar, line, area and pie. Each series has one finite value per category. A pie has one nonnegative series. Invalid or partial input remains code."
    ]
  },
  "chat/turn-activity": {
    summary: "Shows a compact status while an agent prepares its reply.",
    usage: {
      use: [
        "Show the current activity while reply content is pending."
      ]
    },
    interaction: [
      {
        trigger: "Wait for a reply",
        result: "The working label remains visible. A clock appears only when the run has a recorded start."
      },
      {
        trigger: "Reply content arrives",
        result: "The indicator leaves. Answer content becomes the progress signal."
      }
    ],
    implementation: [
      "Run state owns the phase and start time. The conversation shows no thought or tool trace."
    ]
  },
  "chat/selection-actions": { summary: "Actions for selected text in a conversation." },
  "chat/answer-context-refs": { summary: "The sources referenced in an agent’s reply." },
  "chat/answer-ref-pill": { summary: "A compact link to a referenced source." },
  "chat/answer-insights": {
    summary: "Shows authored observations without nested cards.",
    usage: {
      use: [
        "Use labels, values and brief context to support an answer."
      ]
    },
    interaction: [
      {
        trigger: "Open an insight with an action",
        result: "Follow its safe destination. Passive items add no control."
      },
      {
        trigger: "Narrow the answer",
        result: "The grid changes from two columns to one. Optional row layout scrolls locally."
      }
    ],
    placement: [
      "Group each fact with space. Do not add an inner surface inside an insight item."
    ]
  },
  "chat/assistant-kit": {
    summary: "Reusable progress, decision and result patterns for an assistant conversation.",
    usage: {
      use: ["Render runtime-provided public activity, pending decisions, results and errors using the shared chat components."],
      avoid: ["Specimen data does not establish a connected producer. Never infer tool outcomes, quota limits, private reasoning or progress stages from missing runtime data."],
    },
    placement: ["Unframed activity headings and step labels share the reply’s left text edge. Loading and status marks trail those labels. Numbered reasoning steps retain their nested hierarchy, and cards, quotes and lists retain their internal insets. Compose these shared owners without caller-specific margin corrections."],
    interaction: [
      { trigger: "Select a choice", result: "Controlled radios change the draft choice only. The separately named action button commits through the caller." },
      { trigger: "Commit while a request is pending", result: "The shared busy lock disables choices and actions, preventing duplicate submissions. A rejected promise retains the pending request and reports failure through a toast." },
      { trigger: "Restore a settled request", result: "The result paints immediately without replaying an entrance or stealing focus." },
      { trigger: "Review an inline selection", result: "The anchored action requests a suggestion through the caller. Review preserves surrounding text; Apply replaces only the selection, while Dismiss may return to the selected text for another attempt." },
    ],
    accessibility: {
      keyboard: [
        { keys: "Enter / Space on Activity or a step summary", result: "Toggle the native details disclosure. Its content remains ordinary readable text." },
        { keys: "Tab, arrow keys and Space in a choice group", result: "Reach the native radio group, change its single controlled selection and select an option without committing the action." },
        { keys: "Space on a plan checkbox", result: "Toggle the included step through the caller; a separate Run action commits the selected plan." },
        { keys: "Enter / Space on an action", result: "Invoke the labelled approval, dismissal, retry or edit action only when available. Disabled and busy controls cannot dispatch it." },
      ],
      focus: [
        "Approval results receive focus only after a request made in that mounted card, while focus has not moved elsewhere. Restored results and late completions must not steal another control's focus.",
        "The card's result target is programmatically focusable, while its native inputs and shared buttons retain the normal keyboard order and focus indicators.",
      ],
      semantics: [
        "Activity details use native summary semantics. Step state comes from supplied data; observed summaries do not invent completion badges or timers.",
        "Approval choices use a labelled fieldset and native radios. The card exposes busy state and the selected option remains controlled by the caller.",
        "Standalone loading and result components may announce status. In an integrated transcript, use announce=false or announceResult=false when its persistent conversation status region already owns that announcement; do not announce the same transition twice.",
        "Reduced motion preserves available content and controls while removing decorative movement. Restoring a result never replays local success motion.",
      ],
    },
    implementation: [
      "Shared Button and native form controls own interaction semantics. Runtime permissions, persistence and rollback remain with the caller; a disabled presentation is not an authorization boundary.",
      "ApprovalCard keys local action history by request identity, so a new request does not inherit another card's pending lock or success animation.",
      "The seven library-only patterns share interactive sample owners between the demo gallery and this catalog. Availability comes from chat-assistant-capabilities; sample controls never stand in for runtime producers.",
    ],
  },
  // ── Composer ──────────────────────────────────────────────────────────
  "chat/chat-composer": {
    summary: "Writes and sends a message about the current project or artifact.",
    usage: {
      use: [
        "Use the shared composer for chat, feedback and help.",
        "Starters, commands and answer choices fill a draft. The person presses Send."
      ]
    },
    interaction: [
      {
        trigger: "Send during a reply",
        result: "The new message enters the conversation immediately. The runtime stops the prior response safely and starts with the new input."
      },
      {
        trigger: "Press Stop with no draft",
        result: "End the current reply and retain received content."
      },
      {
        trigger: "Type /",
        result: "Open available commands. A command may open choices or fill the draft."
      },
      {
        trigger: "Type @ or choose Add context",
        result: "Open team members, skills, plugins and documents."
      },
      {
        trigger: "Open Add",
        result: "Offer file upload and context. The Mac host can also attach or create a file in its approved workspace folder."
      },
      {
        trigger: "Write multiple lines",
        result: "The textarea grows, then scrolls. The action row keeps a compact spacing ramp."
      }
    ],
    accessibility: {
      keyboard: [
        {
          keys: "Enter",
          result: "Send, or choose the active menu result."
        },
        {
          keys: "Shift + Enter",
          result: "Insert a new line."
        },
        {
          keys: "Arrow keys / Home / End",
          result: "Move the active menu result without leaving the textarea."
        },
        {
          keys: "Escape",
          result: "Close the open menu and retain the draft."
        }
      ],
      focus: [
        "Context insertion retains the caret. IME composition does not choose results or send a message."
      ]
    },
    implementation: [
      "There is no Up next queue or agent selector. Use /model and /effort for run settings. The microphone sits beside Send.",
      "The host owns admission, stop, persistence and rollback. A refused send retains the draft."
    ]
  },
  "chat/voice-dictation-bar": {
    summary:
      "Shows the sound level and time while you dictate, with discard and finish controls.",
    usage: {
      use: [
        "The composer's input row while a dictation session is live. It replaces the row (add, message, mic, send) rather than joining it, so there is one stop control on screen and the dock height never moves.",
      ],
      avoid: [
        "Any surface that is not the composer row. It is sized to that row and reads as a mode of it.",
        "Showing progress for a non-speech task. The waveform is driven by a live input level; with nothing to measure it is decoration that claims to be a reading.",
      ],
    },
    responsive: [
      "The two 44px controls are rigid; the meter is the part that gives. On a phone it shows fewer bars, dropping the oldest, rather than clipping the finish button out of the dock. An error sentence may wrap to two lines.",
    ],
    interaction: [
      {
        trigger: "Speak",
        result:
          "Thirty-two bars track the live input level, driven by the signal itself rather than by a spring per bar. A live timer counts up beside them.",
      },
      {
        trigger: "Stop speaking, while the engine catches up",
        result:
          "The bars settle to a low constant instead of flatlining, the timer freezes, and finish is disabled. A dead meter reads as a dropped session; a quiet one reads as thinking.",
      },
      {
        trigger: "Reduced motion",
        result:
          "The bars hold one static level. The meter's job is to say the microphone is live, and a fixed silhouette still says it.",
      },
      {
        trigger: "An error the engine can recover from",
        result:
          "One sentence replaces the signal, and a retry takes the finish slot. No-speech, network, aborted and unknown are retryable; the permission and hardware codes are not, because pressing retry would fail identically.",
      },
    ],
    accessibility: {
      focus: [
        "Every control prevents default on `mousedown`. The caret in the composer must survive discarding, retrying or committing a session.",
        "The editor stays mounted but painted out, and comes BEFORE this row in the DOM, so Tab from it reaches Discard and then Stop and insert. Escape discards from the editor or from either control.",
      ],
      semantics: [
        "The legacy row is `role=\"group\"` labelled `Voice dictation`. The v2 row is labelled `Voice input`. Speech language never changes interface copy.",
        "The waveform and the timer are `aria-hidden`, and the waveform is absent in every error state. Level and elapsed time are not information; they are reassurance for the eye. There is no language caption.",
        "Each control's tooltip text and its `aria-label` are the same constant by construction, so the sighted and the announced name cannot drift apart.",
        "Announcements are the composer's job, through the live regions it keeps mounted. This row renders; it does not speak.",
      ],
      gaps: [
        "Interim words are neither announced nor drawn. Everyone hears and sees nothing until a chunk is finalized and inserted, because the alternative is a sentence that rewrites itself mid-read.",
      ],
    },
    implementation: [
      "It is entirely presentational: every piece of state arrives as a prop. That is the seam that lets a streaming and a non-streaming speech engine share one surface, and it stops being true the moment this row owns a timer or reads a provider.",
      "Six error codes map to one recovery line each. `error.detail` exists and is deliberately never rendered: a stack-shaped string in the composer is a bug report, not help.",
      "Each bar's height is written as a `--voice-level` custom property rather than animated by Motion. A continuous signal must not run thirty-two springs.",
      "A Node guard (`verify:voice-dictation-ui`) keeps pending words out of the legacy row; v2 renders them in the draft mirror. It also fails if a control stops being a shared 44px Button circle, or the meter leaves the foreground token.",
      "The entrance is a short fade with no travel and no scale, because this row is IN FLOW, where a translate reads as a jump against stationary neighbours. There is no exit: leaving voice mode brings the idle controls straight back, so two rows never share the slot.",
    ],
  },
  "chat/chat-suggestions-popover": {
    summary:
      "Choose a starter prompt to fill the message box without sending it.",
    usage: {
      use: [
        "The empty focused composer, to replace blankness with three or four things worth asking.",
      ],
      avoid: [
        "A box that already has text, chips or an open palette in it. The composer gates on all of those; a starter list over a half-written message is an interruption.",
        "A menu of commands. This is prose the reader can send; the slash palette is the command surface.",
      ],
    },
    placement: [
      "The same anchored slot as the mention palette, above the bar. Only one surface can hold that slot, which is why the composer hides the others rather than stacking them.",
    ],
    responsive: [
      "Capped at `min(392px, 62dvh)` and scrolls past it, so a long starter list cannot grow taller than the viewport on a short window.",
    ],
    interaction: [
      {
        trigger: "Open",
        result:
          "Rows stagger bottom to top and the surface scales up from 0.96. Both are deliberate: the origin is the composer's own edge, so the list grows out of the box the reader is looking at.",
      },
      {
        trigger: "Press a row",
        result:
          "The prompt fills the composer and the caret lands at the end of it, ready to edit. It is never sent for the reader.",
      },
    ],
    accessibility: {
      focus: [
        "Row `mousedown` is prevented, so choosing a starter with the mouse leaves the caret in the composer where the reader will keep typing.",
        "Tab reaches each native prompt button. Enter or Space fills the draft and returns the caret to the composer.",
      ],
      semantics: [
        "The prompt actions are native buttons in a group labelled `Suggested prompts`. They fill a draft; they do not represent a persistent selection.",
      ],
      gaps: [],
    },
    implementation: [
      "Not a portal. It resolves `bottom: calc(100% + 10px)` against `.composerWrap`, so it must render as a child of the composer's own positioning parent.",
      "The entrance is documented in `chat-suggestions-popover.tsx:16-22`: origin at the composer edge, rows staggered bottom to top, a deliberate exception to the settle-from-larger house rule.",
    ],
    dependencies: [
      {
        name: "motion: variants",
        href: "https://motion.dev/docs/react-animation#variants",
        role: "runs the container-then-rows stagger with `staggerDirection: -1`. Reduced motion drops to a plain opacity change; the scale and the stagger are the flourish, the presence is the information.",
      },
    ],
  },
  "chat/mention-palette": {
    summary: "Adds people or project context to a draft.",
    usage: {
      use: [
        "Use @ and Add context for team members, skills, plugins and documents."
      ]
    },
    interaction: [
      {
        trigger: "Filter results",
        result: "Show matching context groups and their available items."
      },
      {
        trigger: "Choose an item",
        result: "Insert its reference at the caret. Keep the draft unsent."
      },
      {
        trigger: "Use /",
        result: "Open the command inventory instead. Commands and mentions keep separate jobs."
      }
    ],
    accessibility: {
      keyboard: [
        {
          keys: "Up / Down / Home / End",
          result: "Move the highlighted result."
        },
        {
          keys: "Enter / Tab",
          result: "Insert the highlighted item."
        },
        {
          keys: "Escape",
          result: "Close the menu without discarding text."
        }
      ]
    }
  },
  "chat/composer-harness-pill": {
    summary: "Choose the model for this conversation.",
    usage: {
      use: [
        "Use the standalone control where the surface needs an explicit model choice."
      ]
    },
    interaction: [
      {
        trigger: "Choose a harness or model",
        result: "Update the selection through the shared mode owner. The choice does not send a message."
      },
      {
        trigger: "Review unavailable setup",
        result: "Use the named setup action. A label does not establish a runtime connection."
      }
    ],
    implementation: [
      "This is separate from the Add menu. Add contains files and context."
    ]
  },
  "chat/harness-local-setup": {
    summary:
      "Shows any setup needed before your coding tool can respond.",
    usage: {
      use: [
        "Inside the AI harness row's \u201c\u2026\u201d menu, under Tools on this device in the Memory tab on My projects. That menu is where a reader chooses who answers, and it is the only mount: the composer's Model submenu lists the current harness's models and never mounted this rung.",
        "Any time the chosen harness cannot answer on this machine and there is a step the reader could take about it.",
      ],
      avoid: [
        "Reporting success. There is no ready state to draw: the row leaves, and the Runs line above it is the readback; for what the turn will actually do, read `chat/conversation-status`.",
        "Asking about a folder, a path or a project. The in-thread `chat/approval-card` owns folder consent.",
        "Anything about OpenClaw or Hermes. They answer at an address rather than from a copy of themselves on this Mac, so there is no installation to set up and the rung never appears for them.",
      ],
    },
    placement: [
      "Under Runs, Model and Effort, with its own separator that it draws itself. Only the rare Stop the runner on this Mac rung sits below it.",
      "The submenu is 72 units wide rather than the parent's 56, because it holds a sentence rather than a value.",
    ],
    interaction: [
      {
        trigger: "Open the submenu",
        result:
          "A visible sentence naming the state, then one or two items. The sentence is never a tooltip: a state a reader has to act on cannot be explained by something only a mouse can find.",
      },
      {
        trigger: "Open install instructions",
        result:
          "The vendor's own page in the reader's browser, through the Mac shell's existing external-link handler. Nothing of ours is involved in the install.",
      },
      {
        trigger: "Check again",
        result:
          "The roster re-walks the search order. This is real proof for a missing binary, because discovery caches only what it found, so a CLI installed a minute ago is found now.",
      },
      {
        trigger: "Open Terminal and sign in",
        result:
          "Terminal opens already running the tool's own login. Nothing about the roster changes and the trigger still says Sign in, because nobody here saw a sign-in. The menu stays open behind the Terminal window.",
      },
      {
        trigger: "I've signed in, try again",
        result:
          "The app forgets what the last failed run taught it and asks again. It claims nothing: the line says the harness will be tried on the next message, and if it is still signed out the reply will say so.",
      },
      {
        trigger: "Choose it on this Mac\u2026",
        result:
          "The Mac app's own file dialog, and nothing crosses back but the path it returns. It is offered on all three machine states rather than only the missing-binary one, because a second copy that IS signed in is the usual reason someone reaches for it. Cancelling is not a failure and is not dressed up as one.",
      },
      {
        trigger: "A path has been chosen",
        result:
          "The full path, read back verbatim under its own separator, with `Detect it automatically again` beneath it. Named in full rather than summarised: a standing instruction the reader gave once and will not remember is not something \u201ca path you chose\u201d lets anyone check. The readback follows the path rather than the state, so signing out does not hide it.",
      },
      {
        trigger: "Press it twice quickly",
        result:
          "Nothing stacks. A second press while the dialog is still on screen says the file panel is already open, which is now the only thing that sentence describes. It used to be said for two seconds AFTER the panel closed, so cancelling and immediately retrying, the likeliest recovery there is, was refused with a false statement. Once the panel closes it reopens on the next press.",
      },
      {
        trigger: "The Mac cannot save the choice",
        result:
          "The harness is still pointed at the program, and the line says so and adds that it lasts until you quit. A choice that works and will be forgotten is a caveat on a success, not a failure; reporting it either as clean or as refused would be wrong in one direction each.",
      },
      {
        trigger: "Press an item and have the answer come back ready",
        result:
          "The row holds its place and shows the outcome instead of vanishing under the cursor. It is gone the next time the menu opens.",
      },
      {
        trigger: "Switch harness with the submenu open",
        result:
          "The held outcome drops. It was taken for the harness it was about, and a Codex sentence over a healthy Claude Code would be a claim about the wrong machine.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Down / Up", result: "Reaches the rung with the other axis rows. The sentence inside is a label and takes no stop." },
        { keys: "Right / Enter", result: "Opens the submenu and moves into it. Left closes it and returns to the row." },
        { keys: "Enter, on an item", result: "Runs the act and keeps the menu open, which is deliberate: the sentence explaining the next step must survive the click." },
        { keys: "Escape", result: "Closes the submenu, then the menu. Nothing is committed or lost." },
      ],
      focus: [
        "Both items go inert together while an act is out, so a second press cannot race the first.",
        "The row is latched in place for the duration of a menu-open once it has appeared, so focus is never dropped by the row disappearing mid-gesture.",
      ],
      semantics: [
        "The label is a verb and carries no value column, so the row announces the act rather than a state with no name.",
        "The trigger's title carries the machine's own reason and remedy, which is the only place a binary path is printed, and it is supplementary, never the sole carrier of the state.",
      ],
      gaps: [
        "The resolved line is not a live region. Every act ends in a sentence that appears in silence, so a screen-reader user has to walk back into the submenu to read it.",
        "Nothing announces the Check again item changing to Checking… or going inert.",
        "The trigger's title is the only place the machine's own reason appears, and a title is effectively pointer-only.",
      ],
    },
    implementation: [
      "Every state comes from one function, `localHarnessSetup`, which lives beside the roster it reads. This component is its only caller and reads no roster field itself: not the entry, not the shell block, not the readiness list.",
      "Install state is resolved before auth state, always. You never ask a reader to sign in to something that is not installed.",
      "The picker and its readback sit OUTSIDE the three-way state branch. Inside the missing-binary arm, where they were, the success path hid them: you point at a copy, the Mac finds it, the rung becomes Sign in, and the standing instruction you just gave has no readback and no way off it. `chosenPath` is declared on all three of the seam's states for that reason, and the rung follows the field rather than the verb.",
      "When the roster says a harness is unavailable and the Mac says it is ready, the rung is absent. Two owners contradicting each other is not a state to guess at, and every guess is a sentence telling the reader to fix something that is not broken.",
      "Nothing here clears what a failed run taught except the item the reader presses. Opening Terminal does not, which is the difference between a channel named for what it does and one that pretends to measure.",
      "The two acts are gated on a feature string AND on the method being present, so an older Mac app in front of a newer page degrades to the sentence plus one more step rather than drawing a button that resolves to nothing.",
      "No credential, command, path or token crosses in either direction. The login script is a frozen literal owned by the Mac process and the page cannot name it.",
      "It contains no string containing the word folder, and that is asserted by a test rather than left to review.",
    ],
    dependencies: [
      {
        name: "radix-ui: DropdownMenu (Sub, SubTrigger, SubContent, Label, Item, Separator)",
        href: "https://www.radix-ui.com/primitives/docs/components/dropdown-menu",
        role: "the whole rung. There is no new primitive and no new token here; the sentence uses the shared muted caption register.",
      },
    ],
  },
  "chat/project-picker": {
    summary:
      "Find and choose the project for a chat.",
    usage: {
      use: [
        "Attaching a chat to one of your projects.",
        "Anywhere the question is \"which of my projects\", because every such surface fills it from the same enumeration and so cannot disagree about folder order or pod membership.",
      ],
      avoid: [
        "Choosing anything other than one of the viewer's own projects. The row shape is the My-projects option type; a different set of things to pick needs its own picker.",
        "Adding the caller's affordances inside it. It picks; the context banner's hover remove-X stays with the banner.",
        "Opening it from outside. There is no controlled seam, so a caller that needs to script the popover open has to own its own popover.",
      ],
    },
    placement: [
      "Opens upward and start-aligned by default, because the composer's dock is at the bottom of the screen.",
      "8px off the trigger with 12px of collision padding, so it repositions at a viewport edge rather than clipping.",
    ],
    responsive: [
      "288px wide, or the viewport minus 40px on a narrow screen.",
      "The list is height-capped at 390px or 62% of the viewport height and scrolls inside the popover; the search field and the clear row stay put above and below it.",
    ],
    interaction: [
      {
        trigger: "Open the popover",
        result: "Focus goes to the search field rather than the first row, so typing narrows immediately.",
      },
      { trigger: "Type", result: "Matches on the project name and its area name together." },
      {
        trigger: "Arrow down or up, then Enter",
        result: "Moves the active row and picks it without the hand leaving the search field.",
      },
      {
        trigger: "Hover a row",
        result:
          "That row becomes the active one, so the pointer and the keyboard cannot disagree about which row Enter will take.",
      },
      {
        trigger: "Pick, or clear",
        result:
          "The popover closes and the query resets. Clearing returns focus to the trigger; picking leaves focus where the caller puts it.",
      },
      {
        trigger: "More matches than the popover will show",
        result:
          "A footnote counts what is hidden and says to search. The list is capped rather than turned into a scroll marathon, and the cap is never silent.",
      },
      {
        trigger: "Nothing selected",
        result: "The footer clear row is not rendered at all. There is nothing to clear.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Reaches the trigger; opening moves focus into the search field." },
        { keys: "Down / Up", result: "Move the active row. They are wired to the search field." },
        { keys: "Enter", result: "Picks the active row." },
        { keys: "Esc", result: "Closes the popover and returns focus to the trigger." },
      ],
      focus: [
        "The popover's own auto-focus is prevented and focus is placed in the search field on the next frame instead, so the caret is where the reader is going to type.",
        "Clearing the selection restores focus to the trigger, which is the control that survives the change.",
      ],
      semantics: [
        "The search field is a combobox pointing at the list, and its active-descendant names the highlighted row. The cursor moves while focus stays in the field.",
        "The list is a labelled listbox and each row is an option reporting whether it is the selected project.",
        "Listbox and row ids come from React's own id hook, because two pickers can be mounted at once and shared ids would make the second one's active descendant resolve into the first one's rows.",
        "The trigger names the state and the action together: \"Change project, {name}\" when one is picked, the placeholder when none is.",
      ],
      gaps: [
        "The rows are buttons carrying the option role, so they sit in the tab order as well as under the active-descendant cursor. A listbox is meant to be one stop; a full list here is forty-eight.",
        "Arrow keys work from the search field only. Tab into the rows and Up/Down do nothing.",
        "\"No projects found\" and the overflow footnote are plain paragraphs inside the listbox. Neither is announced when the count changes, and neither is an option.",
      ],
    },
    implementation: [
      "The row cap has a FLOOR, not just a ceiling. At 24 a pod grant took the signed-in user from twelve projects to thirty, and Drafts, always the last group, fell off the end, so a loose draft could not be attached to a chat at all. That is the exact bug the Drafts group was added to fix.",
      "Fill `projects` from `myProjectOptions()`. The picker's project type IS the My-projects option type; it never re-derives the list.",
      "Area headings are computed by comparing each row to the one before it, so the incoming array's order IS the grouping. Sort before you pass it in or the same area will head two groups.",
      "`alwaysShowIcon` exists because the composer's banner hides the glyph (its own remove-X draws one right beside it) and a standalone trigger has no such sibling, so it would lose the glyph exactly when it names a project.",
      "`triggerRef` is for a caller that unmounts an adjacent control and needs somewhere to put focus back.",
      "It is styled from the floating chat's CSS module. The picker was born in the composer and still shares its surface vocabulary, so a visual change here lands on the composer banner too.",
    ],
    dependencies: [
      {
        name: "radix-ui: Popover",
        href: "https://www.radix-ui.com/primitives/docs/components/popover",
        role: "the root, portal, trigger and positioned content, including the side, align and collision handling and the dismiss behaviour. The search, the filtering, the active-row cursor and the per-instance ids are this repo's.",
      },
    ],
  },

  // ── Conversation ──────────────────────────────────────────────────────
  "chat/conversation-view": {
    summary: "Shows messages and work products in their authored order.",
    usage: {
      use: [
        "Use one transcript owner for workspace chat and feedback.",
        "Keep user attachments with their message. Show agent-created artifacts as separate objects."
      ]
    },
    interaction: [
      {
        trigger: "Hover or focus a message",
        result: "Reveal its nearby timestamp and available Reply, Copy and response actions."
      },
      {
        trigger: "Use a touch device",
        result: "Reach message controls without hover. A long press also opens the message menu."
      },
      {
        trigger: "Receive a table or chart",
        result: "Render it outside the prose bubble. Keep wide table scrolling inside its own region."
      },
      {
        trigger: "Wait for an answer",
        result: "Show a compact working label. Do not show reasoning or tool traces."
      },
      {
        trigger: "Restore a conversation",
        result: "Paint saved content immediately without replaying message entrances."
      }
    ],
    implementation: [
      "One status region announces turn state. Bubbles do not each announce streaming text.",
      "Permissions, retry gates and authoritative citation targets remain with their shared owners."
    ]
  },
  "chat/conversation-status": {
    summary:
      "Announces message status to screen readers.",
    usage: {
      use: [
        "Reporting a phase the reader cannot see: an answer that finished while they were scrolled away, a send that did nothing, an approval that resolved.",
      ],
      avoid: [
        "Narrating a stream. Thinking and streaming deliberately collapse into a single phrase; the working label changes several times a second and announcing each one is what this replaced.",
      ],
    },
    interaction: [
      {
        trigger: "Open a chat whose last turn finished yesterday",
        result:
          "Silence. The region never announces the state it mounted in, so a thread switch is not a report that a reply is ready. The next turn to finish still announces, because the suppression is keyed to which turn as well as to the words.",
      },
      {
        trigger: "Press send while this chat is already answering",
        result:
          "One small muted line under the thread saying so. Without it the press looks live and does nothing: the composer is showing Stop.",
      },
      {
        trigger: "Press send while some OTHER chat is answering",
        result:
          "Nothing is refused and nothing is said. The message goes, and the two replies arrive on their own threads. The line only comes back at the third simultaneous reply, when it names the ceiling and asks you to stop one.",
      },
      {
        trigger: "Wait, instead of pressing send again",
        result:
          "The line retires itself when the run it names ends. It is re-asked live rather than stored as a finished sentence, so a reader who simply waits is never left reading a refusal that has stopped being true. The one exception is a chat answering in another window, which this window cannot watch; that line is dropped when the other window's claim lapses.",
      },
      {
        trigger: "Press Try again",
        result:
          "The same question is asked once more as a new attempt. The failed turn stays where it is, because the thread is a record, so nothing is rewritten in place.",
      },
      {
        trigger: "Another chat starts answering",
        result:
          "Try again stays live here. It goes disabled only when the store would really refuse the replay: this chat already answering, this chat answering in another window, or three replies already running. It used to die everywhere the moment any chat spoke, which is the refusal this whole change exists to end.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Reaches `Try again` in the turn's actions row. The region itself is not focusable and has nothing to press." },
        { keys: "Enter or Space", result: "Asks again. Disabled while THIS chat is generating, or admission is unavailable, so the control cannot start a conflicting retry." },
      ],
      semantics: [
        "One `role=\"status\" aria-live=\"polite\" aria-atomic=\"true\"` region. Atomic on purpose: it holds one short sentence read whole, never a growing answer whose additions were the point.",
        "The refusal is the only state that is drawn as well as spoken, and it is the same sentence in both.",
      ],
      gaps: [
        "A reader who never reaches the foot of the thread and is not using a screen reader has no visible sign that a reply finished; the bubble filling in is the only cue.",
        "`Try again` carries no explanation of what went wrong. The bubble above it does, in a `title` attribute that is a hover tooltip in practice.",
      ],
    },
    implementation: [
      "The words come from `conversationAnnouncement` and `sendBlockText`. Neither sentence is written at a call site, which is what keeps the composer's disabled starters and this region saying the same thing about the same busy chat. `sendBlockText` lives in `chat-runs.ts` beside the gate that produces its three reasons, so the words and the admission decision cannot drift apart.",
      "The refusal is looked up per thread. With several chats answering there is a refusal PER chat, and one shared slot would have printed one chat's refusal under another chat's last turn.",
      "Eligibility for retry is `turnIsRetryable` and phase is `turnStateOf`. The button restates neither; it returns null when the owner says no.",
      "Suppression is a `useState` initializer holding the key the region mounted with, not an effect. Read live, it would speak on every thread switch.",
      "The approval sentence arrives as a prop. This region is deliberately the one place that speaks and not a second place that decides.",
    ],
  },
  "chat/approval-card": {
    summary: "Asks for a real permission or decision before an action starts.",
    usage: {
      use: [
        "Use a card when the person must choose or authorize an action.",
        "Keep the request heading visible in pending and settled states."
      ]
    },
    interaction: [
      {
        trigger: "Choose an option",
        result: "Update the selected radio only. A separate action commits the choice."
      },
      {
        trigger: "Commit",
        result: "Disable repeated actions while the caller handles the request. A rejected call stays retryable and reports a toast."
      },
      {
        trigger: "Settle",
        result: "Replace actions with one compact result row. Approved, dismissed and failed states retain the same card structure."
      },
      {
        trigger: "Restore a settled request",
        result: "Show the result immediately. Do not replay a success entrance or take focus."
      }
    ],
    accessibility: {
      focus: [
        "Move focus to a local result only when the person started that request and has not moved elsewhere."
      ],
      semantics: [
        "Use a labelled fieldset for choices and aria-busy while submitting. The transcript owns announcements when the card is inside chat."
      ]
    }
  },
  "chat/conversation-details": {
    summary:
      "The chat page, including its header, messages, and details panel.",
    usage: {
      use: [
        "Any full-page chat: a project thread, a project-less one, or a thread about a single artifact.",
        "When the page has to stay in step with the shell about one right panel: its open state, width, tab and docked artifact are all passed in.",
      ],
      avoid: [
        "A transcript inside another page. This renders a full-height row with its own header and panel; for the turns alone use `chat/conversation-view`.",
        "Owning the panel's state locally. Both details views mount their own panel instance, so a view that kept its own open state would let a chat and a reader disagree about the same panel.",
      ],
    },
    placement: [
      "A horizontal row: the content column on the left, the full-height right panel flush to the window edge. Opening the panel shrinks that column, header included.",
      "The panel switch is NOT in the header. It hangs off the row's top-right corner at one set of coordinates whether the panel is open or shut. Inside the header, opening the panel threw it about 300px left, out from under the pointer that had just pressed it.",
      "The empty state is bottom-anchored: it fills the height and pushes the greeting and starters down against the composer, where they are actionable.",
    ],
    responsive: [
      "The thread caps at 760px and its title is the same 32/36 heading token the project details and the artifact reader use, so moving between pages never re-sizes the page's name.",
      "From 1280px up, an open context card insets the scroll body's right padding so the card is not sitting on the thread.",
      "Both the empty branch and the thread branch pad their bottom by the floating composer's measured height.",
    ],
    interaction: [
      {
        trigger: "A new turn arrives",
        result:
          "The thread re-pins to the bottom and follows the answer as it streams, unless you have scrolled up to read history, in which case it stays where you left it until you come back near the bottom.",
      },
      {
        trigger: "Leave a chat mid-reply and open another one",
        result:
          "The reply you walked away from keeps running. Each chat holds its own answer, its own working label and its own context; the thread you are reading is the only thing that changed. When the one you left finishes, it raises an unread dot on its row in the left panel and stays where it is; nothing pulls you back mid-sentence.",
      },
      {
        trigger: "Open the right panel with no artifact in the thread",
        result:
          "The panel still opens, to its teaching empty state. With an artifact in the thread it opens scoped to the most recent one.",
      },
      {
        trigger: "The thread finishes a NEWER design while the panel is docked on an older one",
        result:
          "The panel retargets to the new design, once per target. Dragging it back to the older artifact on purpose is not undone on the next render.",
      },
      {
        trigger: "Another chat is generating a reply",
        result:
          "Nothing here changes. The starters stay live and a press sends, because this chat and that one answer side by side. Up to three replies run at once.",
      },
      {
        trigger: "This chat is answering here, or in another window, or three chats already are",
        result:
          "The starters go disabled and say which of the three it is, rather than failing silently on press. Three, not two: the panel reads `canStartRun`, which counts the cross-tab claim as its own refusal. The at-capacity line names the way out (stop one), because that is the only one of the three the reader can clear themselves.",
      },
      {
        trigger: "Open an artifact from the context card",
        result: "The panel opens on it, and keyboard focus returns to the row it came from when the panel closes.",
      },
    ],
    accessibility: {
      focus: [
        "Opening an artifact from the context card remembers the row that launched it and restores focus there on close. That is the whole reason the origin key still exists after the morph was dropped.",
      ],
      semantics: [
        "The thread's title is the page's `h1` and the section around the thread is labelled by it.",
        "A project-less chat is given no breadcrumb at all, rather than a placeholder. Naming the area it was started from would read as \"this chat lives in that project\".",
      ],
      gaps: [
        "The chrome header's title is an `h2` while the in-page title is the `h1`, so a heading scan meets the smaller rank first.",
        "The empty branch renders no `h1` at all. A new chat has no name yet and nothing takes the rank in its place.",
        "The auto-scroll that follows a streaming answer is silent. The phase itself is announced one level down, by the status region at the foot of the thread.",
      ],
    },
    implementation: [
      "The thread is read ONCE here and the seeded \"Chatting about X\" intro message is dropped at that single read. Five things downstream count turns: the empty state, the header's scroll tracking, the context stack, the entries and the panel's default artifact. Filtering at each of them is how they came to disagree.",
      "Splicing rule: only a `done` ASSISTANT message with an artifact becomes its own entry. A user's artifact stays on the message that carried it.",
      "`chatContextIdentity` keys the context bucket on the PLACE, not on the walk that reached it, so one chat seeds one context under either breadcrumb.",
      "The retarget effect stores the thread it was earned on in a ref and clears it when the thread changes. This component is not remounted between threads, so a memory left standing is the previous conversation's opinion applied to this one.",
      "An `artifact:` thread resolves its title from the artifact store first, then the docked panel card, then the thread's own messages. Store first, because it is the only one of the three that reflects a later rename.",
      "Every mounted right panel writes `--right-panel-inset` to the document element and this view always mounts one, open or closed. It is page-global and never taken back.",
      "`opensAsDesignSurface` decides both the retarget and the design-specific starters, so a chat about an imported Google Doc is an artifact thread without being asked to cover a prototype's hard states.",
    ],
  },
  "chat/chats-view": {
    summary:
      "Browse your conversations, with pinned and recent chats first.",
    usage: {
      use: [
        "Finding a thread you half-remember. The whole list in one scroll, most recent first, with a project filter attached to the list it narrows.",
        "The destination the left panel's Chats section opens into. Both surfaces read one enumeration, so a chat cannot sit in a different order or under a different name on the two of them.",
      ],
      avoid: [
        "Reading or continuing a thread. This page only opens one; the thread and its frame are `chat/conversation-details`.",
        "An embedded or pre-scoped list. A caller cannot hand it a subset. Narrow it with the in-page project filter, or build your own list from the same chat enumeration the left panel reads.",
      ],
    },
    placement: [
      "A full canvas destination wearing the same chrome header as the conversation, reader and feedback views, so arriving at the index and opening a chat from it do not swap one kind of top bar for another.",
      "No right panel on the index, so the header leaves no seat for the panel switch.",
      "The project filter sits on the section heading, beside the list it filters, not up in the chrome. A control that changes what a section CONTAINS belongs with the section.",
    ],
    responsive: [
      "The reading column caps at 880px and centres. The scroll body reserves a scrollbar gutter, so a list that grows past the viewport cannot shift the column sideways when the scrollbar arrives.",
      "The section heading and its filter wrap onto two lines rather than squeezing the title to an ellipsis.",
      "The bottom of the list is padded by the floating composer's measured height, so the last row clears the dock instead of hiding under it.",
    ],
    interaction: [
      {
        trigger: "Hover a row",
        result:
          "The shared row reveal, in full at `ui/list-row`. What this page adds is where the menu sits: inboard of the time, in a seat held open at rest, so the last-active times stay in one right-hand column and nothing moves.",
      },
      {
        trigger: "Pick a project in the filter",
        result:
          "The list narrows and any window with nothing left in it disappears entirely. With no matches the page names the project it found nothing in rather than printing a generic empty line.",
      },
      {
        trigger: "Open a row",
        result:
          "Three steps, the same three the left panel's chat row takes: the session is materialized, the app's selection moves to the target the enumeration already resolved, and the canvas swaps to that conversation.",
      },
      {
        trigger: "A chat ages",
        result:
          "The windows are floors measured back from the START of today, so a chat sent this morning stays under Today all day and moves to Yesterday at midnight, not at the same hour tomorrow.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Reaches the row's open control. One stop per row, covering the whole row." },
        {
          keys: "Tab, within a row",
          result:
            "Reaches the overflow menu after the open control. It is transparent at rest but never leaves the tab order, and focusing it reveals it.",
        },
        { keys: "Space / Enter", result: "Opens the focused chat." },
      ],
      focus: [
        "The open control is an invisible button laid over the whole row; its focus ring is drawn on the row's own rounded box.",
        "Focus anywhere inside a row lights the same wash hover does, so the keyboard route highlights the row it is standing on.",
      ],
      semantics: [
        "Each recency window is its own section under its heading, and the rows inside it are list items.",
        "The open control has no text of its own, so it carries its name as a label: \"Open {title}\".",
        "The leading kind glyph and its plate are hidden from screen readers. The title and the project line already say what the row is.",
      ],
      gaps: [
        "There is no `h1` on the page. The chrome header's title is an `h2` and \"Recent chats\" is another `h2`, so a heading scan finds two peers and no page title.",
        "Filtering silently replaces the list. Nothing is announced: not the new count, and not the case where the answer is none.",
      ],
    },
    implementation: [
      "`useAllChats()` is the enumeration and the left panel's Chats section reads the same one. `groupByTimeWindow` only CUTS that order into windows and never re-sorts, because any order this page invented is an order the panel, which shows the first few rows, could not show.",
      "The filter starts with `myProjectOptions()` for membership and canonical folder order, then `projectsWithChats()` intersects that list with `useAllChats()`. Projects with no visible chat are omitted, and the rail is hidden unless at least two projects remain. Filtering the canonical list, rather than inventing options from rows, keeps loose drafts and foreign stored sessions from being misfiled.",
      "The row is `ListRow` + `RowGlyphPlate` and declares no fill or radius of its own. The plate has one owner in `src/lib/glyph-plate.ts`.",
      "The row's `-mx-2 px-3` is a bleed, not padding: 8px out and 12px back, so the glyph plate lands on the same `px-1` axis the headings sit on. Aligning by dropping the padding instead would shrink-wrap the hover wash to the text.",
      "`SessionOverflowMenu` is imported from `workspace-nav`, not re-declared, so the two surfaces that list every chat offer the same things to do with one.",
      "The header's scroll hairline keys off raw `scrollTop` rather than `useScrolledUnderHeader`: there is no in-page hero title here for the header to track.",
      "`ProjectPickerPopover` keeps its own `open` state with no controlled seam, which is why the filter cannot be opened from outside the component.",
    ],
  },
  "chat/floating-chat": {
    summary:
      "The message box at the bottom of the page.",
    usage: {
      use: [
        "The app's one persistent composer, on every page that can be talked to.",
        "This layer is what decides the context the message carries. On a page it is the whole workspace; over an open artifact it is that artifact plus the workspace around it, which is why it is handed the card and not just the title. \"Summarize this\" has to read the document, not its name.",
        "Driving somebody else's conversation through the controlled seam: the feedback intake hands it a placeholder, a busy flag and its own send, and gets the shared dictation, attachments and context for free.",
      ],
      avoid: [
        "A field inside a page's own layout. This layer owns the viewport and floats above the artifact reader; a form's own input belongs to the form.",
        "Mounting a second composer for an alternate conversation. Drive this one instead. One composer means one dictation, one attachment path and one context owner.",
        "Assuming it always renders. With nothing to talk to and no place to stand, it returns nothing at all.",
      ],
    },
    placement: [
      "A fixed layer over the whole viewport, above the artifact reader. The layer itself is inert and only the dock inside it takes pointer events, so the page stays clickable around the chat box.",
      "The dock centres inside the CONTENT region rather than the window: between the canvas's live left edge and the open right panel's width, so it re-centres beside the panel instead of sitting under it.",
      "It rests 40px above the canvas's bottom edge.",
      "The dock is centred with left/right plus auto margins and stays transform-free on purpose, so nothing measuring or repositioning it has to see through an ancestor transform.",
    ],
    responsive: [
      "Width is the smaller of 692px and the content region minus 56px, so it shrinks with the canvas rather than overflowing it.",
      "The dock measures its own occupied height and publishes it to the page; every scroll view pads its bottom by that number, which is how the last row of any list clears the box. It re-measures when the composer grows and on viewport resize.",
      "The right panel writes its live width every frame during a reveal or a resize drag, and the dock's right edge follows frame-for-frame. There is deliberately no CSS transition on that edge. One would put the composer behind the cursor mid-drag.",
    ],
    interaction: [
      {
        trigger: "Send with no conversation open",
        result:
          "Starts a new chat and asks the shell to open it. The scope is the folder on screen, read off the space path rather than the last-loaded area, so a chat started at a root stays root-level.",
      },
      {
        trigger: "Send while an artifact is open",
        result:
          "The reply lands under the artifact. The reader stays where it is and no separate conversation page opens.",
      },
      {
        trigger: "THIS thread is answering",
        result:
          "Its composer shows Stop and refuses a second send into the same thread. A composer sitting on any other thread is untouched: it still shows Send, and pressing it starts a reply that runs alongside this one.",
      },
      {
        trigger: "Press Stop",
        result:
          "It ends the reply in the chat you are looking at, and only that one. Stop belongs to a thread rather than to the window, so the answer you left running in another chat keeps going.",
      },
      {
        trigger: "Three chats are already answering",
        result:
          "Every composer refuses the next send and says the ceiling has been reached and one of the three must be stopped. It is a stated refusal on purpose: without it the fourth run fails below the store, where the transports run out of workers, and the reader gets an error block where they should have got “wait”.",
      },
      {
        trigger: "Pick a lifecycle action elsewhere in the app",
        result:
          "The box opens with the ask already typed and the send left to you. The draft is claimed here because the composer belonging to the new thread does not exist yet at the moment of the click.",
      },
      {
        trigger: "Open an artifact from a page that already had the dock",
        result:
          "The same composer stays mounted so its ghost text slides from the project prompt to \"Ask about {artifact}\" rather than hard-swapping.",
      },
      {
        trigger: "Reduced motion",
        result: "The gradient glow behind the bar is not rendered at all, whatever the glow setting says.",
      },
      {
        trigger: "Type a slash command",
        result:
          "New chat and rename are offered only where they are true: a controlled composer gets neither, and an artifact thread gets new chat only, because it has no session name of its own to change.",
      },
    ],
    accessibility: {
      focus: [
        "The composer takes focus on mount only on a fresh thread whose project is still editable. That is the one case where the box, not the page, is what you arrived for.",
      ],
      semantics: [
        "The layer is a labelled region, \"Workspace chat\" by default, so a screen reader can jump to the composer from anywhere on the page.",
      ],
      gaps: [
        "A controlled dock that omits its own label is still announced as \"Workspace chat\". The intake's name for itself has to be passed in.",
        "The scope is carried by the placeholder alone. It is rewritten in place when you open an artifact or change folders, and nothing announces the change.",
        "Nothing announces that a send started a new conversation and moved the page, and nothing announces the dock disappearing when a page has no chat scope.",
      ],
    },
    implementation: [
      "It returns null when there is no chat scope: no controlled seam, Explore with no product group, no folder view, no thread. A real state, and the first thing to check when the composer \"vanished\".",
      "The composer's key is `controlled?.id ?? conversationThreadId ?? activeSessionId`. The artifact thread id is deliberately NOT in it, so opening an artifact does not remount the box; send routing uses the artifact thread directly.",
      "The slash host is supplied here rather than by the composer. The composer is thread-blind on purpose, one control above a dock that follows you between chats, so the rows that need a session id can only be filled in at this level, and they follow the same id the composer is keyed on.",
      "`barScope` is ONE derivation read twice: by the send, and by the composer's insert menu. Two would let the menu list a file the send scope cannot reach.",
      "Whether the bar shows Send or Stop is a question about ONE thread, asked of `isThreadRunning(runs, threadId)` in `chat-runs.ts`. It used to be `streamingThreadId !== null`, and the same boolean was read as four different questions across the app, three of them wrong the moment two chats could answer at once. There is no “is anything running” any more except the ceiling, `runsAtCapacity`, and that is for admission and never for greying one bar out.",
      "The Stop the bar renders has to carry this bar's thread id. `stop` takes one, so a handler wired to the window instead of the thread type-checks, renders, presses, and cancels a different conversation's answer with no sign that it did. The floating dock and the conversation composer are frequently on DIFFERENT threads at the same moment, which is exactly when this is invisible.",
      "The canvas-inset tuple is hosted on this layer rather than on the document element, so a sidebar collapse invalidates styles on the composer layer only.",
      "`--chat-dock-clearance` is written to the document element and removed when the dock unmounts or loses its scope. It is page-global, which is why a docs cell has to shadow it.",
      "The context project list uses the shared recent-project enumeration, with the thread's current project unshifted when needed. Reading areas directly once hid loose drafts.",
      "The glow span carries a capture hook, not a styling one: its breathing animation is infinite, so the camera stylesheet pins it to the resting frame rather than photographing two different breaths.",
      "The dock is transform-free and centred with `left`/`right` plus `margin-inline: auto`, precisely so the `layout` FLIP between bar and window measures true. Never add a CSS transition to `right`: the right panel writes that value live during a resize drag, and a transition leaves the composer trailing the cursor.",
    ],
    dependencies: [
      {
        name: "motion: useReducedMotion",
        href: "https://motion.dev/docs/react-use-reduced-motion",
        role: "reports the preference that suppresses the glow. Only the hook is taken: the dock's position, width and centring are CSS, and this component animates nothing through Motion.",
      },
    ],
  },
  "chat/new-chat-empty-state": {
    summary:
      "A greeting and starter prompts for a new conversation.",
    usage: {
      use: [
        "The first thing in a chat with no turns yet: the product mark, one encouraging line, and five starter prompts.",
        "A project-less chat. No project is a real state here and takes the copy generic rather than printing an empty name.",
        "A thread with a design docked beside it. The starters become prompts that move THAT design, instead of asking for one the reader is already looking at.",
        "Telling the reader why the starters are inert. A warning block explains it, with a Stop beside it when there is something to stop, and the something is THIS chat's run, not the window's, so the button ends the reply the sentence is about.",
      ],
      avoid: [
        "An empty list anywhere else. This is the chat box's partner and lines its content up with the composer below it; for an empty content view use `project-details/space-empty-states`.",
        "Passing a starter list in. The list has three owners in precedence order, the selected mode, then a docked design, then the project's own asks, and a fourth answer beside them is how they start to disagree.",
        "Reading a starter as a sent message. Picking one fills the box and leaves the send to the reader.",
      ],
    },
    placement: [
      "A 692px column, centred, matching the chat box below it. Its content is inset to the composer's own text inset, so the mark, the greeting and every row icon line up with the ghost text rather than with the page gutter.",
    ],
    responsive: [
      "The column stops growing at the composer's 692px width and shrinks with the region below it.",
      "The warning block stacks its copy above the Stop button below `sm` and puts them on one row from `sm` up.",
      "Row titles and details truncate rather than wrap, so a narrow thread keeps five rows of the same height.",
      "The Stop button is `min-h-11`, the one 44px touch target in this surface.",
    ],
    interaction: [
      {
        trigger: "Hover a starter row",
        result:
          "A soft squircle highlight bleeds slightly past the row on both sides and the trailing arrow slides in from the left. The highlight sits behind the content, so the icon stays flush with the divider above it.",
      },
      {
        trigger: "Arrive here by clicking New chat in the left panel",
        result:
          "The staggered entrance is skipped and the rows are correct on frame one. A page switch is a refresh. The decision is frozen at mount, so the reveal still plays when the empty state appears in place, such as when a thread is cleared.",
      },
      {
        trigger: "Reduced motion",
        result:
          "Same result by the other route: no stagger, no settle, the cards simply present.",
      },
      {
        trigger: "Arm the Agent pill above the composer",
        result:
          "Both halves change at once and by two different routes: the greeting follows the derived mode, and the starter list becomes the armed tool's own set. An armed pill outranks a docked design, because the pill is a promise about where the message goes.",
      },
      {
        trigger: "Pick a starter",
        result:
          "The prompt is written into the box with the caret after it, ready to edit. It PREFILLS the composer. Nothing here sends for the reader.",
      },
      {
        trigger: "A reply is running in a different chat",
        result:
          "Nothing here goes quiet. The starters are only disabled by something about THIS chat (its own reply in flight, or its own reply in flight in another window) or by the window's three-at-once ceiling. A neighbouring conversation working away is not a reason to stop you starting this one.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Stops on the Stop button when the warning block is up, then on each enabled starter row." },
        { keys: "Space / Enter", result: "Fires that starter's `onSelectPrompt`." },
      ],
      focus: [
        "Rows take a 2px `--ring` focus-visible ring on the whole row, which is the same rounded box the hover highlight paints.",
        "Disabled rows use the native `disabled` attribute, so they leave the tab order entirely rather than being focusable and inert.",
      ],
      semantics: [
        "The shell is a `<section aria-labelledby>` tied to the greeting by `useId`, so the whole empty state is announced as a region named by the line the reader can see.",
        "The greeting is an `<h2>`.",
        "The warning block is `role=\"status\" aria-live=\"polite\"`, so a reply starting mid-read announces the reason the prompts went quiet without stealing focus.",
        "The row's accessible name is its title plus its detail, both plain text. Truncation is visual only; the full line is still read.",
        "The row's accent circle and the trailing arrow are `aria-hidden`; the accent is a lane colour, not information.",
      ],
      gaps: [
        "Nothing links the warning block to the rows it disabled. A screen-reader user tabbing past the block reaches nothing and is not told why. The rows are gone from the tab order with no `aria-describedby` explaining it.",
        "The product mark above the greeting announces itself as “⌘Space” (see `chat/product-glyph`), which is heard before the greeting and cannot be suppressed from here.",
        "Nothing announces that the starter list has changed when the Agent pill is armed. The list under the composer changes silently.",
      ],
    },
    implementation: [
      "The component is thin on purpose: it reads `useComposerMode()` and `useComposerStarters()` from context, resolves the precedence in four lines, and hands everything to `EmptyShell` + `SuggestionCards` in `new-chat-empty-state-parts.tsx`. Mount it under a `ComposerModeProvider` or the pill and the starters silently disagree.",
      "The column is inset by `--empty-inset`, derived as `--composer-pad-x + 1px + 44px + 7px + 2px`: the pill padding, its 1px border, the Add button, the row gap and the textarea padding, which is where the composer's text starts. `onSelectPrompt` is handed the prompt text, the starter's own mode and its optional agent mode, so the caller does not re-read the composer. `useNavSwapStaticOnMount` is what freezes the entrance decision. The mode reaches the greeting and nothing else; no product caller passes a mode to `startersFor`. `disabledReason` mounts the warning block and `onStop` puts the button in it.",
      "The precedence is `designArtifactName && !handoff ? designArtifactStartersFor(name) : composerStarters`. An armed pill wins outright; only an unarmed composer lets the docked design name the prompts.",
      "Whether a thread counts as “about a design” is not a `kind` test. The caller resolves the thread's artifact and asks `opensAsDesignSurface`, so a document carrying a real prototype qualifies and an imported Google Doc does not. Testing `kind === \"design-prototype\"` here would need editing again the next time something can dock.",
      "`greetingFor` is recomputed on `seedKey`, which is listed in the memo deps behind an eslint-disable because it is a cache key and not a value the greeting reads. Change it per chat, not per render.",
      "The greeting blends its seed with `Math.random()`, so it differs run to run. Do not build a snapshot test or a captured specimen on the shipped greeting; pass a literal.",
      "The call to action is tied to the BUTTON, not to the reason. “Stop it to start one of these prompts.” is appended only when `onStop` is passed, because `sendBlockText` has three arms now and only one of them, a run on this very thread, comes with something this band can stop. Appended unconditionally it read “Three chats are already generating replies. Stop one to start another. Stop it to start one of these prompts.” at the ceiling, and told a reader whose thread is held by another window to press a button that is not there.",
      "The row entrance settles DOWN from `scale: 1.03` with a 0.05s stagger. That direction is the house rule, not a taste call here.",
    ],
    dependencies: [
      {
        name: "motion: variants, useReducedMotion",
        href: "https://motion.dev/docs/react-animation#variants",
        role: "staggers the starter rows through a container/item variant pair in `new-chat-empty-state-parts.tsx`. The nav-swap freeze that suppresses the stagger is this repo's and sits alongside Motion's reduced-motion check, not inside it.",
      },
    ],
  },
  "chat/feedback-conversation": {
    summary:
      "A guided conversation for help, bug reports, and feature requests.",
    usage: {
      use: [
        "The three intake destinations behind Help, Report a bug and Request a feature.",
        "A guided question-and-answer flow that should feel like the product's chat rather than a dialog stack.",
      ],
      avoid: [
        "A single-field report. This is a multi-step machine ending in a review summary; one question belongs in a modal.",
        "Adding a text box of your own. The intake drives the shared floating composer through its controlled seam. A local textarea would fork dictation, attachments and context.",
      ],
    },
    placement: [
      "A full canvas destination with the same chrome header as every other details view. The intake is a place you go, not a sheet over where you were.",
      "No right panel, so the header leaves no seat for its switch.",
      "The chat box docks at the bottom of the window with the app's own, rather than scrolling away inside the transcript.",
    ],
    responsive: [
      "One 760px column holds the transcript, the controls and the save status. That is the same measure as the workspace chat, because they are the same object to a reader.",
    ],
    interaction: [
      {
        trigger: "Answer a question",
        result:
          "The turn is appended, the machine advances, and the composer's draft is dropped: the draft's identity is keyed to the step, and a new question is a new prompt.",
      },
      {
        trigger: "Open the intake and back out without answering",
        result:
          "Nothing is left behind. The chat row is minted lazily on the first real answer, so an abandoned intake never litters the Chats list.",
      },
      {
        trigger: "Give the first answer",
        result:
          "A project-less chat row appears in the sidebar's Chats section and is selected. Later answers rename that row rather than minting a second one.",
      },
      {
        trigger: "Press the header's back arrow",
        result:
          "It cancels the intake rather than merely leaving: the conversation is closed with a cancellation turn.",
      },
      {
        trigger: "Submit",
        result:
          "The record posts and the line under the controls reads Saving, then Saved to the product backlog. A failure shows the reason with a Retry beside it instead of dropping the answers.",
      },
      {
        trigger: "Workspace is answering",
        result:
          "A working turn is appended to the transcript. The wait is in the conversation, not a spinner on the controls.",
      },
    ],
    accessibility: {
      focus: [
        "The page title takes focus on mount, programmatically and outside the tab order, so a keyboard or screen reader user lands on the name of the intake rather than at the top of the app chrome.",
      ],
      semantics: [
        "The transcript is wrapped in a polite `role=\"log\"` announcing additions, so each new question is read as it arrives. That wrapper is the intake's own; the workspace chat does not have it.",
        "The save status is a `role=\"status\"` and a save failure is a `role=\"alert\"` with its Retry inside it.",
      ],
      gaps: [
        "Focus is never moved to the new question or to the controls that appear with it. After each answer the keyboard user is left where they were, usually the composer, which is where the next answer goes, but Skip and the choice buttons take a Tab hunt to reach.",
        "The intake's log region wraps transcripts whose agent bubbles are live regions of their own. Nested live regions are resolved differently by different screen readers, and nothing here decides which should speak.",
        "Nothing warns that the back arrow cancels rather than navigates.",
      ],
    },
    implementation: [
      "The composer is `createPortal(<FloatingChat controlled={…} />, document.body)` with the target hardcoded. That is why this component cannot be mounted in a docs cell: any host that renders it gets a fixed composer over everything on the page.",
      "`controlled.id` is `${record.id}:${step}`. That string IS the draft's identity, and changing it is what clears the box between questions.",
      "Feedback messages are mapped to chat messages through `parseAnswerMarkdown`, the one markdown seam, so an intake answer is typographically the same object as a workspace answer.",
      "The chat row is minted only once the record already holds a user turn. Minting on any machine change created a titled, message-less row no prune could reach: the empty-thread prune keys on the new-chat title, and this row carries \"Report a bug\".",
      "The record is project-less by definition and carries only the source path for provenance, so it is never stamped with, or listed under, a random project.",
      "The portal is gated on a `useSyncExternalStore` that returns false on the server; it must not run during SSR.",
    ],
    dependencies: [
      {
        name: "react-dom: createPortal",
        href: "https://react.dev/reference/react-dom/createPortal",
        role: "docks the shared composer at the document body. Only the portal is taken; the composer, its draft, its dictation and its attachments stay the app's.",
      },
    ],
  },
  "chat/feedback-controls": {
    summary:
      "Choices and actions for the current feedback question.",
    usage: {
      use: [
        "The affordance half of the feedback intake, one branch per step of its machine.",
        "As the exhaustive specimen for that machine: it is pure props, so every branch of a flow whose host cannot be mounted is reachable here.",
      ],
      avoid: [
        "A different guided flow. The branches are named after feedback steps; a second machine means a second cascade in one file, so give it its own controls component.",
        "Adding a Continue button to a free-text step. Rendering nothing is the design. The composer's send is the affordance.",
      ],
    },
    responsive: [
      "The three impact choices stack in one column below 420px and become a 3-up grid from 420px up.",
      "A help topic, an impact box and the consent row are each at least 44px tall, so the strip is usable with a thumb.",
    ],
    interaction: [
      {
        trigger: "Pick an impact",
        result:
          "The choice is held inside the control and nothing is submitted until Continue, so a mis-tap is not a submitted answer.",
      },
      {
        trigger: "Workspace starts answering on the help step",
        result:
          "The topic list disappears rather than dimming. The list and a typed question are two ways to do one thing, and the choice has already been made.",
      },
      {
        trigger: "Press Edit on a review row",
        result: "The machine returns to that step. The row is a way back into the flow, not a label.",
      },
      {
        trigger: "Skip an optional question",
        result:
          "The review summary prints \"Skipped\" on that row instead of leaving it blank, so a deliberate gap can never be mistaken for a bug.",
      },
      {
        trigger: "Reach the bug consent step",
        result:
          "Continue stays disabled until the box is ticked. Consent is never implied by advancing.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Steps through the current branch's controls. There is never more than one branch on screen." },
        {
          keys: "Arrow keys, on the impact choices",
          result:
            "Move between the three. They are real radio inputs in one named group and the visible boxes are their labels.",
        },
        {
          keys: "Space, on the consent row",
          result: "Ticks the checkbox. The whole row is its label, so the target is the row rather than the 16px box.",
        },
      ],
      focus: [
        "The impact radios are visually hidden inside their labels, so the ring is drawn on the box the eye sees rather than on an invisible input.",
        "Help topics and the review rows' Edit buttons draw their own focus-visible rings.",
      ],
      semantics: [
        "The review card is a section named \"Review bug report\" or \"Review feature request\".",
        "The impact choices are a fieldset whose off-screen legend carries the question, so the group is announced with what it is asking.",
      ],
      gaps: [
        "The help-topic list and the yes/no pair put an `aria-label` on a plain `<div>` with no role. A name on a generic element is ignored, so those group labels reach nobody and the buttons are announced one at a time with nothing around them.",
        "Nothing announces that the branch changed. The strip is replaced under the reader when the machine advances and it sits outside the transcript's live region, which covers the question but not the controls.",
        "On the four optional steps the Skip button stands alone, with no programmatic tie to the question it skips.",
      ],
    },
    implementation: [
      "A first-match cascade in source order. The optional-step check runs before the review check, so reordering it would put a Skip button on a summary.",
      "It returns `null` for the steps it does not claim, five of the machine's thirteen. That is not a missing branch: on a free-text step the composer is the affordance, and an empty specimen is the honest picture.",
      "`ImpactControl` keeps the pending choice in its own state and calls back only on Continue. Lifting that state to the caller would submit on selection.",
      "Review rows render `value || \"Skipped\"`, so an empty string and an unanswered step deliberately read the same.",
      "No library: the impact radios are native inputs hidden with `sr-only` and styled through `has-checked:` on their labels, and the consent box is a plain visible checkbox.",
    ],
  },

  // ── Messages & answers ────────────────────────────────────────────────
  "chat/answer-blocks": {
    summary: "Renders an answer as prose, lists, code, tables and authored objects.",
    usage: {
      use: [
        "Use this renderer for every assistant answer."
      ]
    },
    interaction: [
      {
        trigger: "Render prose",
        result: "Keep adjacent prose together in one bubble."
      },
      {
        trigger: "Render a chart, table, insight or option set",
        result: "Give the object its own surface outside the bubble."
      },
      {
        trigger: "Read a wide table",
        result: "Use available width, then scroll inside its named keyboard region."
      },
      {
        trigger: "Receive malformed chart data",
        result: "Keep the source readable as code. Do not infer missing values."
      }
    ],
    implementation: [
      "The Markdown parser, plain-text copy and Markdown export share the AnswerBlock model. Historical tool events remain data and have no transcript trace."
    ]
  },
  "chat/answer-option-cards": {
    summary: "Offers one grouped set of choices to add to a message.",
    usage: {
      use: [
        "Offer choices when the person has a real decision to make.",
        "Keep descriptions and rationale beside their option in one simple list."
      ]
    },
    interaction: [
      {
        trigger: "Select an option",
        result: "Change one radio selection. Do not stage or send it."
      },
      {
        trigger: "Press Add to message",
        result: "Stage the complete choice in the current composer. Show Added only after that composer confirms it."
      },
      {
        trigger: "Change choice",
        result: "Return to the choice list without sending."
      },
      {
        trigger: "Staging fails or becomes stale",
        result: "Retain a retryable choice. Do not confirm a late result from another thread or account."
      }
    ],
    implementation: [
      "ApprovalCard owns the visual list and result row. The answer-option draft owner handles delivery and scope."
    ]
  },
  "chat/artifact-object-card": {
    summary: "Opens an artifact from a compact identity card or reader preview.",
    usage: {
      use: [
        "Use small cards in the conversation and medium previews in the reader.",
        "Use bare mode only when the reader already supplies the title and type."
      ]
    },
    interaction: [
      {
        trigger: "Open the card",
        result: "Show the artifact details. Nested controls keep their own action."
      },
      {
        trigger: "Show analytics in chat",
        result: "Use ChartCard for the plot and adaptive legend. Keep the complete legend visible."
      },
      {
        trigger: "Show a document in chat",
        result: "Show its category and title. Leave the document preview to the reader."
      },
      {
        trigger: "Add to project",
        result: "Let the caller commit the change, then show its confirmed result."
      }
    ],
    implementation: [
      "Prototype previews and phone-frame morph props are retired. Analytics and document data keep their existing owners.",
      "Only compact cards use chatCardLayout. Plot and legend are not cropped by a thumbnail height."
    ]
  },
  "chat/product-glyph": {
    summary:
      "The product mark shown above a new chat’s greeting.",
    usage: {
      use: [
        "The avatar in the new-chat empty state: the mark that identifies ⌘Space as the one talking to the reader.",
        "Sizes from 20 to 64px. The interior geometry is fixed, so that is the range the mark stays legible at.",
      ],
      avoid: [
        "The left panel's identity row. The switcher and the collapsed rail draw their own product mark with different interior geometry, and that is the one to match there.",
        "A generic icon slot. For product iconography go through the icon set documented under Foundations, Icons, not the brand mark.",
        "Looking for a colour setting. There is none, on purpose: the mark inherits the text colour of whatever it sits in, so you colour it by colouring its container.",
      ],
    },
    responsive: [
      "Square by construction: `size` sets both width and height on a `0 0 24 24` viewBox, and the element is `shrink-0` so a flex parent cannot squash it.",
    ],
    interaction: [
      {
        trigger: "Ask for the pulse, with motion allowed",
        result:
          "A 4.5s opacity loop between 1 and 0.82, repeating forever. It is deliberately below the threshold of a breathing effect: the mark should feel alive, not animated.",
      },
      {
        trigger: "Reduced motion",
        result:
          "The pulse never starts and the glyph holds at full opacity. Asking for it is a request, not a guarantee.",
      },
    ],
    accessibility: {
      semantics: [
        "Hardcoded `role=\"img\"` with `aria-label=\"⌘Space\"`, so the mark is always announced.",
      ],
      gaps: [
        "There is no way to silence it. `className` is the only pass-through, so a decorative use (the empty state's avatar, where the greeting says the same thing) still announces “⌘Space” first. A caller that wants it quiet has to wrap it in an `aria-hidden` element.",
      ],
    },
    implementation: [
      "The chat avatar has its own CommandSpaceMarkAvatar identifier and a four-cell, connected outline. Use its current owner rather than an unrelated brand or navigation mark.",
      "Every stroke and fill is `currentColor`. That is the whole theming surface: colour it with a text utility on the element. Hardcoding a fill breaks the inherit-from-text contract every caller depends on, including dark mode.",
      "`transformOrigin: 50% 50%` is set even though only opacity animates, so a caller adding a scale later gets a centred one.",
    ],
    dependencies: [
      {
        name: "motion: animate, useReducedMotion",
        href: "https://motion.dev/docs/react-animation",
        role: "runs the infinite opacity loop and gates it on the reduced-motion preference. Nothing else in this component is Motion's; the mark is plain SVG.",
      },
    ],
  },

  // ── Context cards ─────────────────────────────────────────────────────
  "chat/chat-context-banner": {
    summary:
      "Shows the project and stage for your next message.",
    usage: {
      use: [
        "Showing and changing what the next message is about: the project, and within it the stage.",
      ],
      avoid: [
        "Anything that ends up in the message text. A mention becomes a chip in the draft; this band is about the conversation, not the sentence.",
      ],
    },
    placement: [
      "This band belongs to the composer, not to the conversation. It tucks 10px behind the top of the bar, and that only works with the bar directly below it.",
      "The stage menu opens upward from the start edge at a fixed width. The banner sits at the bottom of the window, so a downward menu would have nowhere to go.",
    ],
    responsive: [
      "On a coarse pointer the band takes a 54px floor and the picker and remove controls grow to 44px. The project name caps at 220px and truncates.",
    ],
    interaction: [
      {
        trigger: "Remove the project",
        result:
          "The stage picker and its divider go with it. A stage has no meaning without the project it belongs to.",
      },
    ],
    accessibility: {
      focus: [
        "Clearing the project unmounts the button that was pressed, so focus is handed back to the picker trigger on the next frame. Without that, focus falls to the document body and the keyboard reader loses the composer.",
      ],
      semantics: [
        "The remove control names its target: `Remove {project} from chat context`, not `Remove`.",
        "The stage picker is a radio group, so the current stage is announced as the selected one rather than as a list of equal choices.",
      ],
    },
    implementation: [
      "Sort `projects` by area before passing them in. Group headings are emitted whenever `areaId` differs from the previous row, not by a real grouping pass, so an unsorted list prints the same area heading several times.",
      "It mounts through the composer's `contextBanner` slot and tucks behind the bar with a negative bottom margin. The stage menu is `side=\"top\" align=\"start\"` at a fixed 230px.",
    ],
    dependencies: [
      {
        name: "radix-ui: DropdownMenu",
        href: "https://www.radix-ui.com/primitives/docs/components/dropdown-menu",
        role: "the project and stage menus, including the radio group for stage. The upward placement, the fixed width and the focus hand-back after a removal are this repo's.",
      },
    ],
  },
  "chat/context-card": {
    summary:
      "An artifact’s name, sources, and actions in a floating card.",
    usage: {
      use: [
        "The artifact details view's standing answer to \"what is this conversation working from?\", given as the artifact's name, its sources, and the two or three actions that belong to the artifact rather than to the page.",
        "A synthetic stage card, such as Core memory, whose connectors are the sources. That caller wires no expand, and the card is correct fully static.",
        "Zero to four sources. Past that the card stops being glanceable and the right panel is the place for the list.",
      ],
      avoid: [
        "The chat view. That surface has its own card, `chat/conversation-context-stack`, which derives Input and Output from the message list instead of taking them as props.",
        "A row of general-purpose commands. The Actions section is version history, screen map and publish; anything else belongs on the details page or in the right panel.",
        "Building the sectioned look by hand. `chat/floating-card` owns the shell, the section and the row, and both floating surfaces are built from it so they cannot drift apart.",
      ],
    },
    placement: [
      "The canvas corner below the details header. The card does not put itself there: the shell holds it against the canvas's own top and right edges, so it is moved by moving the canvas, never by nudging the card.",
      "It floats above the artifact reader rather than under it. Mounted below the reader instead, the card is still in the tree and simply cannot be seen.",
      "It grows and shrinks from its top-right corner, because that is where it lives and where it morphs toward the panel. Any wrapper that transforms it breaks the anchor and the offsets stop meaning what they say.",
      "The header's Open panel tooltip opens below the button; the per-row Edit tooltip opens to the left, so it does not cover the row it belongs to.",
    ],
    responsive: [
      "The width is fixed. `FLOATING_CARD_WIDTH` is `w-80`, shared with the context stack so the two floating cards are the same object at two moments.",
      "The card auto-hides on a canvas measurement, not a media query: a ResizeObserver in ProjectShell sets `contextCardFits` from `canvasRect.width >= readerWidth + CONTEXT_CARD_GUTTER * 2` (372 each side). Collapsing the left panel widens the canvas and can bring the card back at an unchanged window width.",
      "The header toggle overrides that measurement in both directions, keyed to the artifact and thread it was set on, so summoning the card back does not leak into the next artifact.",
      "One touch-target growth: the per-source edit button goes 32px → 44px under `[@media(pointer:coarse)]`. Nothing else in the card changes for a coarse pointer.",
    ],
    interaction: [
      {
        trigger: "Click anywhere on the card body",
        result:
          "Expands into the right panel, but only on a card that was given somewhere to expand to. Pressing Add source or Version history does not also expand it.",
      },
      {
        trigger: "Hover an expandable card",
        result:
          "The whole card lifts very slightly and presses in on tap. A static card does not do this at all, which is how the reader can tell the two apart before clicking.",
      },
      {
        trigger: "An edit lands on the working copy elsewhere in the app",
        result:
          "A Publish changes row appears without the parent re-rendering. The card subscribes to the artifact store itself, so the Actions section can mount underneath a caller that never changed a prop.",
      },
      {
        trigger: "Reduced motion, or a card that is about to fly into the panel",
        result:
          "The card stops playing its own entrance. Mid-flight it is the subject of the morph and a second animation would fight it; under reduced motion the movement goes away and the parent's fade carries it in.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Reaches Open panel, then the Sources add button, then each interactive source row, then each edit button, then the Actions rows. The card body itself is not a stop." },
        { keys: "Space / Enter", result: "Activates whichever of those has focus. Open panel is the keyboard route to expanding the card." },
      ],
      focus: [
        "Every button and interactive row carries its own `focus-visible` ring. The rows are real `<button>` and `<a>` elements from `FloatingCardRow`, so the ring and the activation come from the browser rather than from a handler.",
      ],
      semantics: [
        "The surface is deliberately not `role=\"button\"`. It contains Open panel, Add source, Version history and Publish, and a button role here would nest interactive elements, which is invalid ARIA. Click-to-expand stays on the div and the header button is the announced route.",
        "The accent dot is `aria-hidden`; the colour is decoration and the title carries the meaning.",
        "The title is an `<h3>`, so the card joins the details view's heading outline rather than sitting outside it.",
        "The edit button is labelled `Edit {source label}`, so a list of four pencils is four distinct announcements.",
      ],
      gaps: [
        "Click-to-expand has no keyboard equivalent when `onExpand` is wired but the header button is missing. That cannot happen today, because the same prop mounts both. If that ever splits, the body click becomes mouse-only.",
        "The surface carries `focus-visible:ring-3` classes but no `tabIndex`, so that ring can never paint. It is dead styling, not a focus affordance; do not read it as evidence the card is focusable.",
        "The Actions section appears and disappears with the artifact store with no live region, so a screen reader is not told that a Publish changes row has arrived.",
      ],
    },
    implementation: [
      "The shell holds the card at `--canvas-top + 3.5rem + 16px` / `--canvas-right + clamp(16px, 2vw, 28px)`, with `transformOrigin: top right`. A wrapper that sets a `transform` becomes the containing block for the `fixed` anchor and the offsets stop meaning what they say.",
      "Expansion, the hover lift and the entrance suppression all key on `onExpand` and `layoutId`. Every nested affordance calls `stopPropagation` first, so the card's body click is the only thing the surface handles.",
      "The card is presentational except in one place: the Publish row calls `publishArtifactWithFeedback(card)`, and `hasUnpublishedChanges(card.id)` is read during render. `useSyncExternalStore(subscribe, getVersion, getServerVersion)` is what keeps that honest. Do not lift the publish action to the caller without also removing the subscription, or the card re-renders for a state it no longer shows.",
      "The header's top radius is `calc(var(--radius-2xl) - 1px)`, concentric with the shell's `rounded-2xl` over a 1px border. It was a flat 17px matching an older shell, and the mismatch showed as a wedge of card surface through the translucent header at each top corner. A hardcoded pixel here will regress that.",
      "Do not animate `filter` on this surface. It is `data-squircle`, and the Safari/Firefox polyfill drives the outer shadow through `filter: drop-shadow`; the entrance is `squircleSurfaceRevealVariants`, scale and opacity only.",
      "`layoutId` is passed in, never invented here, so shared-element identity is owned by the shell's `sharedElementIds`. A locally generated id gives the card a counterpart nothing else knows about.",
      "An editable source is not a row with a button in `trailing`. The row is wrapped in a flex div and shrunk with `min-w-0 flex-1` beside a sibling pencil, because the row can itself resolve to a `<button>` and nesting one inside it would be invalid.",
    ],
    dependencies: [
      {
        name: "motion: layoutId, whileHover/whileTap, useReducedMotion",
        href: "https://motion.dev/docs/react-layout-animations#shared-layout-animations",
        role: "carries the card across the morph into the right panel and owns the hover lift. Motion supplies the projection and the gesture. The entrance variants, the reduced-motion branch and the decision of when a card is expandable are this repo's.",
      },
    ],
  },
  "chat/floating-card": {
    summary:
      "The shared card, groups, and rows used for context details.",
    usage: {
      use: [
        "Building a floating context surface, so it reads as the same object as the two that already exist. Three parts: the card surface, a labelled group inside it, and one row of that group.",
        "A row that may or may not be interactive. Give it a destination, an action, or neither for a fact the reader can only read.",
        "The quiet action tone for a verb that should stay muted until hovered, and the strong tone for the one row in a section that is the point of it.",
      ],
      avoid: [
        "A list on the page itself. This is the floating-card idiom at one fixed narrow width; a list in the content canvas belongs to `ui/list-row` and its own hover contract.",
        "Reaching for the shell to get a generic card. For a card on the canvas use the artifact card the canvas draws. This shell carries the workspace card tokens and a fixed width on purpose.",
        "Wrapping a row to add a second action. The context card's editable sources put the pencil beside the row instead, because an interactive row is already a button.",
      ],
    },
    placement: [
      "Sections stack with no gap and mark their own division: every section but the first draws a hairline above itself. First is a positional fact the section has to be told, so a section moved to the top needs updating.",
      "The shell clips its contents, which is what lets a section's fill and dividers land inside the squircle instead of squaring off the corners.",
    ],
    responsive: [
      "`FLOATING_CARD_WIDTH` is `w-80` and is exported separately from the shell, so a caller can reserve that width without inheriting the fill.",
      "Rows never wrap. The label and description both truncate and the icon and trailing slot are `shrink-0`, so a long name shortens rather than growing the card.",
      "Nothing here responds to a breakpoint or a coarse pointer. The 24px add button and the ~32px row keep their size on touch, which leaves both under the 44px touch-target minimum.",
    ],
    interaction: [
      {
        trigger: "Hover an interactive row",
        result:
          "A quiet wash, and an action-tone label darkening from muted to full. A row with nothing to do gets none of this, so a static row can never look clickable.",
      },
      {
        trigger: "Click any row or the add button",
        result:
          "The click stops at the row. This is what lets these parts sit inside a card whose own body is a click target without every row also expanding it.",
      },
      {
        trigger: "Click a row that carries a destination",
        result:
          "Opens in a new tab. There is no in-app navigation branch, so an internal destination has to be wired as an action rather than as a link.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Stops on the section's add button and on each interactive row, in DOM order. Static rows are skipped, correctly: there is nothing to activate." },
        { keys: "Space / Enter", result: "Activates the focused row. The button and anchor branches are real elements, so this is the browser's behaviour and not a key handler." },
      ],
      focus: [
        "Interactive rows and the add button take a 2px `--ring` focus-visible ring. The static `<div>` row takes none, because it cannot be focused.",
        "`group/row` is declared on every row, which is how a caller reveals something on `group-focus-visible/row` as well as on hover. The context stack's chevron depends on it. A row rebuilt by hand loses the focus reveal along with the group.",
      ],
      semantics: [
        "The add button's `aria-label` is `addLabel`, defaulting to the bare word “Add”. Pass a real one, such as “Add source”, or a card with two sections announces two buttons called Add.",
        "The label and description are plain spans that truncate visually. The full text stays in the accessibility tree, so a truncated row still reads out completely.",
        "A section is a `<section>` element with a `<p>` eyebrow, not a labelled region. The label is visible grouping, and a screen reader reaches the rows without hearing it.",
      ],
      gaps: [
        "Touch targets are below the 44px minimum: the add button is 24px and a row is roughly 32px tall, with no coarse-pointer growth. The context card grows its edit button and these primitives do not.",
        "The section label is not programmatically tied to its rows. Two sections read as one flat list of rows to a screen reader, which is why the context stack has to repeat “Input” and “Output” in each row's own description.",
        "`rowRef` is only attached on the `onSelect` branch, even though its type suggests any row. On an anchor or a static row it is silently dropped, so a caller that needs to focus a link row has no handle on it.",
      ],
    },
    implementation: [
      "The three exports are `FLOATING_CARD_SHELL` (fill, hairline and clip), `FloatingCardSection` and `FloatingCardRow`. A row takes `href` for an external link, `onSelect` for an in-app action, or neither. `tone` is `action` or `strong`. The hover wash is `--muted` at 60% and the anchor branch is `target=\"_blank\" rel=\"noreferrer\"`.",
      "`FLOATING_CARD_SHELL` is a class string, not a component, so a caller can put its own `motion.div` under it. That is the whole reason both surfaces can own their own entrance and still share one fill. Turning it into a component would take that away from both.",
      "The row's element type is resolved `href` first, then `onSelect`, then a `<div>`. Passing both silently drops `onSelect`, and there is no warning.",
      "`iconClassName` defaults to `size-4 [&_svg]:size-4`, which squashes anything richer than a 16px glyph. Badge rows pass `\"\"` to opt out. That empty string is meaningful, not a missing value.",
      "The `tone` classes are the only difference between a source, an action and a primary action. Do not add a fourth by passing `className`; a new register belongs in the union so both cards get it.",
    ],
  },
  "chat/conversation-context-stack": {
    summary:
      "Shows the sources and artifacts in a conversation.",
    usage: {
      use: [
        "The chat view's floating card: what this conversation took in, and what it produced. Give it the message list and it works out both.",
        "Any thread where the answer to what the thread is about should stay on screen while the transcript scrolls.",
      ],
      avoid: [
        "The artifact details view. That surface passes its context in as props and uses `chat/context-card`.",
        "Showing a chosen artifact. There is no prop for one, on purpose: the Input is suppressed when its artifact id matches the Output's, so one artifact is never listed twice.",
        "A running turn's output. Only a finished assistant turn carrying an artifact becomes the Output section, so a streaming answer never appears here.",
      ],
    },
    placement: [
      "The same canvas corner as the details view's card, except this one puts itself there against the canvas's own top and right edges.",
      "It sits one layer below the details view's context card, which is right: the two never coexist.",
      "It renders INSIDE the canvas and reads the canvas insets directly. A wrapper at shell level cannot reach it.",
      "A transformed ancestor breaks the anchor and the card lands somewhere arbitrary.",
    ],
    responsive: [
      "Fixed `w-80` from `FLOATING_CARD_SHELL`. The only width response is the right offset, `clamp(16px, 2vw, 28px)`, which opens the gutter slightly on a wide window.",
      "On a coarse pointer the trailing chevrons stop being a hover reveal and are pinned visible, because there is no hover to reveal them with.",
      "Nothing hides this card at a narrow width. The chat view decides whether to mount it at all; the component itself only disappears when it has nothing to show.",
    ],
    interaction: [
      {
        trigger: "Hover or keyboard-focus a row",
        result:
          "A trailing chevron fades in. Its seat is held open at rest, so revealing it never re-lays out the row.",
      },
      {
        trigger: "Close a details view that was opened from a row",
        result: "Focus returns to that row, even if the artifact moved from Input to Output while the view was open.",
      },
      {
        trigger: "Rename or edit one of the listed artifacts anywhere in the app",
        result:
          "The row's title updates in place. The stack watches the artifact itself rather than trusting the message that mentioned it.",
      },
      {
        trigger: "Nothing to show",
        result:
          "The whole card disappears. The caller must not reserve space for it or wrap it in anything visible.",
      },
    ],
    accessibility: {
      keyboard: [
        { keys: "Tab", result: "Stops on each row, at most two. Every row is a real button from `FloatingCardRow`." },
        { keys: "Space / Enter", result: "Opens that artifact through `onOpen`, which is handed both the card and the row's key." },
      ],
      focus: [
        "Focusing a row reveals its chevron through `group-focus-visible/row`, so the keyboard route sees the same affordance the pointer does.",
        "Focus restoration matches the exact `label:artifactId` key first and then falls back to any row ending in `:artifactId`, so an artifact that moved from Input to Output between the two visits still gets focus back.",
      ],
      semantics: [
        "The root is an `<aside aria-label=\"Conversation input and output\">`, so it is a landmark a screen reader can jump to and skip past. The transcript is the main content, not this.",
        "Each row's kind badge renders with `[&_span]:sr-only`, hiding its text label visually while leaving “Document” or “Analytics” in the accessible name.",
        "“Input” and “Output” appear twice on purpose: once as the section eyebrow for the eye, once inside the row's description for the listener, because the eyebrow is not programmatically tied to the row.",
      ],
      gaps: [
        "There is no live region. A new Output section appearing when a turn finishes is silent, and a screen-reader user only finds it by going looking.",
        "`onFocusRestored` is in the effect's dependency list. A caller that passes a new inline function every render, or one that does not clear `focusKey`, re-steals focus on every render. The contract is that the callback clears the key.",
      ],
    },
    implementation: [
      "It is a `fixed` aside at `--canvas-top + 3.5rem + 16px` / `--canvas-right + clamp(16px, 2vw, 28px)` on `z-[110]`, registered with `useCanvasInsetHost()` because it renders inside the canvas. Output requires an assistant message with `status === \"done\"` and an artifact. Rows re-resolve through `getStoredCard` and `applyOverride` on every render.",
      "There is no card prop, and adding one would break the thing this component exists to do: it suppresses the Input when its artifact id matches the Output's, so one artifact is never listed twice. A caller passing pre-picked cards bypasses that.",
      "`latestInput` prefers the most recent user turn carrying an artifact or attachments, and only falls back to the last user turn. So a plain follow-up question does not replace the artifact the thread is actually about.",
      "When the input turn is not exactly one artifact, the component SYNTHESIZES a `document` card (`makeSimpleDoc`, id `conversation-input-{messageId}`, accent `--workspace-indigo`, `visibility: \"session\"`). It is not in the artifact store and has no details view of its own; treat `onOpen` for it as opening a preview, not a record.",
      "`onOpen` receives the row key as its second argument, and that key is exactly what `focusKey` must be set to for the return trip. Dropping the second argument at the call site breaks focus restoration silently.",
      "The button refs live in a `Map` keyed by that row key and are added and removed through the ref callback, so a section that unmounts does not leave a stale node behind for the focus effect to call `.focus()` on.",
    ],
    dependencies: [
      {
        name: "motion: variants, useReducedMotion",
        href: "https://motion.dev/docs/react-animation#variants",
        role: "plays the shared `squircleSurfaceRevealVariants` entrance from a top-right origin and drops it entirely under reduced motion. Positioning, derivation and focus restoration are this repo's. Motion never touches the `fixed` aside, only the surface inside it.",
      },
    ],
  },
}
