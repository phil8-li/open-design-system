# Limits and failure modes

What each part refuses, what happens then, and what your app does. For a symptom without a code, see [Troubleshooting](TROUBLESHOOTING.md).

Test `error.code`, not the text of the message. A message starts with the reason and ends with the fix.

## Limits

| Part | Limit | At the limit |
| --- | --- | --- |
| ChoiceCard | Two to four labeled options and one recommended index in range, or nonblank review text | Invalid data shows a failure without actions. `validateTree` reports `ODS_PROP_VALUE` for an invalid count, index or variant combination. Supply valid data before drawing |
| Native `MobileSheet` | One system navigation stack, medium and large detents | Supply the form content directly and let the host own presentation |
| `MobileActionRow` (iOS) | Start at 12 pt. Reveal past 60 pt or with outward velocity above 200 pt/s. Arm 80 pt beyond the trailing controls | Only the enabled trailing command matching `longSwipeID` fires on release. Reverse below the threshold to disarm |
| Fixed phone dock | Allow 44 pt per destination plus the separate button and margins | The tabs scroll when they cannot fit. The separate action stays visible |
| `ProposalBlock` | Ten lines before expansion. Generated trees allow up to 10,000 combined parts, columns, rows and cells by default | Show all expands the preview. Wide tables scroll horizontally. Conflicts require Refresh. Edited receipts cannot be undone. Invalid parts in a tree report `ODS_PROP_TYPE` |
| `MobileListItem` (web) | Reserve the leading 20 px for Back. Lock at 12 px with 1.25× axis dominance. Above 200 px/s, a flick toward the leading edge opens Archive and a reverse flick closes it. Otherwise, open only past 60 px of reveal | Release at 224 px or more to archive (144 px action width plus 80 px). From an open row, swipe another 80 px. Moving back below the threshold disarms Archive. Cancellation restores the previous position |
| `RecordingRow` and `MobileRecordingRow` | Supply 0–1 levels at 20 Hz via subscription or `AsyncStream`; non-finite values draw silence and values clamp to `[0, 1]`. One finish per attempt | The host owns permission, audio, recognition, text and sending. Rejection retains the draft with Try again and Dismiss. Discard or leaving ignores stale results. Reduced motion renders a still waveform, then settles to dots |
| `ActivityRow` and `MobileActivityRow` | Keep visual `time` to at most 3 characters (for example `2m`, `59m`, `4h`) and pass the full spoken time in `timeLabel`. Place longer dates in `detail` | Status priority is `running` > `unread` > `time` inside the fixed 18 × 18 place so no pixel outside the status slot shifts between states. Web preview is 33 × 44 px (30 × 40 pt on iOS). `activityBands` computes continuous corners without CSS sibling selectors |
| `SwipeActions` and `MobileSwipeActions` | One to three actions (44 px round targets, 16 px gaps: computed open widths 76 / 136 / 196 px). Horizontal drag activates on touch pointers; desktop mouse and keyboard users trigger the same actions via the focus-visible More button, `Shift+F10`, or 500 ms long press. Reserve 20 px at the start edge for Back. Lock at 12 px (`1.25×` web, `1.5×` iOS); vertical scroll wins for the rest of the touch. Open past `min(60, openWidth / 2)` or flick above `200 / s`. Full swipe arms at `openWidth + 80` for one main action only, and is disabled when the surface is narrower than `openWidth + 80` | Cancelled gestures never execute. Opening one row closes any other open row in the same document or group. Every action remains reachable via long press, keyboard More button / `Shift+F10`, or iOS context menu and accessibility actions. Existing `MobileListItem` archive swipe and `MobileActionRow` stay unchanged |
| `DocumentLink` | One caption line and a 44 px target starting at its top | Long titles truncate visually. Keep the target clear of clipping and other controls. Use distinct, trusted destinations |
| Loading placeholders | Pass a nonnegative integer for the visible items. Cost grows with the count | Unknown, fractional or nonfinite counts draw one. Zero and negative integers draw none. LargeList caps at 100. MobileList and TaskSurface treat more than 10,000 as unknown. Use a page count for long lists |
| Task store | 500 tasks, or `maxTasks`. Ids of 1 to 256 characters. `attempt` stops at `Number.MAX_SAFE_INTEGER` | Drops the task that came to rest first, if nobody watches it and it is not recoverable. Else it throws |
| Task snapshot | At most `maxTasks` tasks, also counting tasks that `restore` skips, because each one must be in the store afterwards | Throws, and changes nothing |
| Task notices | One per task and frame for chunks and progress | The newest state wins. `get()` is always current |
| `validateTree` | Depth 64, 10,000 nodes with text counted, 1,000 issues, object props 32 levels deep | Stops with `ODS_LIMIT`. The tree counts as invalid |
| `tokens.json` | 1 MB, 16 levels | The build stops and writes nothing |
| EmptyState | One short heading, one optional sentence and at most one action. The drawing is decorative and page only. | Use a separate loading or error state until you know the list is empty. |
| `MobileTabDock` | 3 to 5 icons | Other counts use labeled tabs. Supply a distinct name and a nonempty icon for every destination |
| `MobileEditorToolbar` | Seven commands per mode and Hide keyboard | The commands scroll horizontally on narrow screens |
| Lists, menus and tabs | No limit. The cost grows in line with the number of items | See the times in [Performance](PERFORMANCE.md). Show fewer items, or use [`react/large-list`](API.md#long-lists) |
| `react/large-list` | 100 mounted rows unless visible rows plus the active row require more | Keep every visible row and the active row, then fit pins and overscan into the remaining places |
| `react/large-list` | Total height above 16,000,000 px (100,000 rows of 160 px) is higher than some browsers can lay out | Split the list into pages or sections |
| `list-window` | Remembers the height and the neighbor of 50,000 rows that left the list. Heights are rounded to 1/64 px | Forgets the oldest ones. They come back with the estimate |
| Stylesheets | One per page. A small one lacks the classes that only host pages use | See [Styles](STYLES.md#host-only-classes-not-included-in-the-tiers) |
| Task state | In memory, in one tab | Save `snapshot()`. Two tabs do not share a store |
| Sidebar cookie | 7 days, path `/`, one name for the site | Use `persistState={false}` and `open` for your own storage |

## Native iOS

`mobileDateGroups` needs comparable IDs to break timestamp ties. `MobileFilterMenu` supports one selection. Give each choice a unique ID and include the default and current IDs in the choices.

`MobileUI` requires iOS 18 or later. It runs offline and does not provide storage, networking or authorization. The host supplies search results, localized content and valid icon pairs. A window has one active sheet and one current toast; another sheet request is refused and a new toast replaces the old one. A destructive command without confirmation is rejected. See the [iOS guide](../ios/README.md).

## Codes from the task store

`createTaskStore`, `start` and `restore` throw. A `TaskError` has the code.

| Code | Cause | What your app does |
| --- | --- | --- |
| `ODS_TASK_ID` | The id is not a string of 1 to 256 characters | Pass a short id |
| `ODS_TASK_LIMIT` | No task can be dropped, or the snapshot has too many | Call `remove` for tasks that left the screen, or raise `maxTasks` |
| `ODS_TASK_VERSION` | A newer package wrote the snapshot | Keep the data. Install that version, or start without it |
| `ODS_TASK_SNAPSHOT` | The data is damaged. The message names the field | Report it, then repair the data or start without it |

`createTaskStore({ maxTasks: 0 })` throws a `RangeError`.

After a crash you have what you saved last. A task that ran comes back as `interrupted`, and `resume` continues from its cursor. The store never retries by itself.

## Code from the list window

`setIds` throws a `ListWindowError`, and the list stays as it was.

| Code | Cause | What your app does |
| --- | --- | --- |
| `ODS_LIST_ID` | An id is empty, is not a string, or is there twice. The message names both places | Pass the id of the record. A label or a place in the list is not an id |

`createListWindow` throws a `RangeError` when `estimate` is not above 0 or `overscan` is not a whole number of 0 or more.

## Codes from `validateTree`

It returns a list of `{ path, code, message, fix }` and does not throw for a bad tree. Do not draw a tree with any issue in the first table. Show your own fallback, and give the list back to the tool that wrote the tree.

| Code | Cause | What to change |
| --- | --- | --- |
| `ODS_UNKNOWN_COMPONENT` | The node is malformed, or the name is not in the registry | Use a name from `registry/components.json` |
| `ODS_UNKNOWN_PROP` | The prop is not allowed. `style`, `dangerouslySetInnerHTML` and unsafe keys never are | Remove it |
| `ODS_PROP_TYPE` | Wrong type, also of a field inside an object or list prop. An action is not `{ "$action": "name" }`. Plain data has a field `component` or `$action`, which are reserved. A prop needs a function, a ref or a DOM element, which JSON cannot hold | Pass the type that `fix` names, or set the prop in code |
| `ODS_PROP_VALUE` | Not one of the allowed values, or a required prop or field is missing. `as` takes a short list of elements, and never `script`, `style` or `img` | Use a listed value |
| `ODS_MISSING_NAME` | No accessible name | Add `aria-label`, `label` or visible text |
| `ODS_NESTING` | Wrong parent, child or ancestor. A node with `composition.singleChild` or `asChild` set to true needs exactly one component child | Correct the nesting or wrap the children in one component |
| `ODS_LIMIT` | Too deep, too many nodes, or a cycle | Send a smaller tree. The check stopped here, so there can be more issues |

The one error that it throws is `ODS_REGISTRY_VERSION`: the registry is newer than the validator. Install both from one version.

[Selection checks](REGISTRY.md#check-selection) are off by default. With `semantic: true` or `semantic: { previous }`, the same object traversal limits apply and all issues share the 1,000-issue limit. The object budget per prop is `maxNodes` with a floor of 256 and a ceiling of 10,000. The list itself counts as one object.

| Code | Cause | What to change |
| --- | --- | --- |
| `ODS_SELECTION_DUPLICATE` | Two choices share a key. `path` names the later field, `relatedPaths` the first | Do not draw. Give each choice a distinct value or each tab a stable id |
| `ODS_SELECTION_UNMATCHED` | No choice matches `value`, or `activeIndex` is not an integer in range | Wait if the app is loading. Otherwise correct the selection before drawing |
| `ODS_SELECTION_DISABLED` | No mobile choice can take focus | Safe to draw. Explain why, or enable a choice |
| `ODS_SELECTION_REMOVED` | The same selection matched a previous item whose key is now gone | Safe to draw. Keep the selection while loading and let the app decide what to do next |

A test draws 1,200 random trees that pass the default check, and none of them fails. The check does not know your data: an unknown field in an item is ignored. Keep an error boundary around a generated screen.

## Other errors in an app

| What | Cause | What to do |
| --- | --- | --- |
| `useSidebar must be used within a SidebarProvider.` | The hook runs outside the provider | Add the provider, or use `useOptionalSidebar()` |
| A listener of a task store throws | Your code | The other listeners still run. The error reaches `window.onerror`, or `uncaughtException` in Node.js |
| `emit` throws an error of yours | Your own `schedule` threw | The state is current. The next chunk asks for a frame again |
| A voice callback rejects | Your capture or transcription | The recorder shows its error state with Retry. See [Mobile](mobile.md) |

## Codes from the build

For maintainers. Each script writes nothing when it stops.

| Code | Cause | Fix |
| --- | --- | --- |
| `ODS_TOKEN_JSON` | Not valid JSON, not an object, over 1 MB, or over 16 levels | Repair `tokens/tokens.json` |
| `ODS_TOKEN_VALUE` | A number out of range, a unit that is not `px`, a missing field, or a missing or old entry in `figma/tokens.figma.json` | Change the value at the path in the message. Add a new token in both files |
| `ODS_TOKEN_COLOR` | A color that is not hex or `oklch()`, or a `var()` | Write the color itself |
| `ODS_TOKEN_PRIMITIVE` | `$primitive` is missing or empty, or two rungs have one value | Keep one rung for one value |
| `ODS_TOKEN_NAME` | A name that CSS or Swift cannot use, or two names that become the same | Rename it |
| `ODS_TOKEN_REGION` | An `@tokens` mark is missing, double, nested or open | Restore the marks from git |
| `ODS_TOKEN_FIXED_ROLE` | A role in `$fixedRoles` is unknown, double, or has two values | Correct the list or the values |
| `ODS_TOKEN_PLATFORM` | An unknown platform, a path that the base does not have, or a wrong Dynamic Type style | Use `ios` and a path from the base |
| `ODS_STYLE_VAR` | A small stylesheet would lose a variable that it uses | Look at the class or variable in the message |
| `ODS_STYLE_ORDER` | A small stylesheet is not a subsequence of the complete one | Run `npm run build:react` and `npm run build:css` first |
| `ODS_STYLE_TIER` | A class of a component is missing, or a small sheet is not inside the next one | Add the source file to `TIERS` in `scripts/build-styles.mjs` |
| `ODS_REGISTRY_BUILD` | A contract is missing, names something that does not exist, or its example does not compile | Correct the file in `registry/contracts/` |
| `ODS_PIN_SHA`, `ODS_PIN_GIT` | The commit id is not 40 characters, or git does not know it | Pass a commit of this repository |
| `ODS_PIN_MISSING_EXPORTS` | The documents name an entry that the commit does not have | Pin a later commit |
| `ODS_PIN_TARGET`, `ODS_PIN_STALE` | No address to change, or an old commit id is left | Restore the install command, or run `scripts/set-install-pin.mjs` again |
