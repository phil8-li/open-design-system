# Open Design System

Design tokens, React 19 components and plain CSS for light and dark work apps. MIT license, v0.2.0, by [Phil Li](https://www.haoyangli.com) (Haoyang Li, `phil8-li`).

[Landing page](https://phil8-li.github.io/open-design-system/) · [Live catalog](https://phil8-li.github.io/open-design-system/ds/) · [Specimen sheet](https://phil8-li.github.io/open-design-system/preview/) · [Compare with other tools](https://phil8-li.github.io/open-design-system/compare/) · [Setup for coding agents](https://phil8-li.github.io/open-design-system/setup.md) · [llms.txt](https://phil8-li.github.io/open-design-system/llms.txt)

## What it does

- **Tokens from one file.** `tokens/tokens.json` holds color, type, space, radius, icon size, motion, target size and container widths. One command writes CSS, Tailwind, TypeScript, JavaScript, Swift, Figma JSON and DTCG 2025.10 files from it.
- **15 component families for React 19:** Button, Cell, Collapsible, DocumentLink, DropdownMenu, EmptyState, Input, ProposalBlock, Separator, Sheet, Sidebar, Skeleton, TabStrip, Textarea and Tooltip. A second entry holds mobile controls.
- **Choices.** [ChoiceCard](docs/API.md#choicecard) asks a question or shows text for review. Attach it to a [task line](docs/ADOPTION-GUIDE.md#task-lines).
- **Panels.** `LayoutScope` keeps menus, sheets and fixed bars inside a split view or a side pane.
- **Review suggestions.** [ProposalBlock and DocumentLink](docs/API.md#suggestions-and-related-documents) preview changes and open related documents. Both have SwiftUI counterparts.
- **Long work.** `TaskSurface` and a small store show many tasks that load, stream, fail, stop and continue. Old content stays on screen.
- **A registry for tools.** JSON describes each component, and `validateTree` checks a generated screen before you draw it.
- **Without React:** CSS files and two small JavaScript helpers.

It is for people and coding agents who build dense, keyboard-first web apps.

**What it does not do.** It has no table, date picker, form library or chart. It sends no requests, saves no content and decides no permissions: your app does. It is not on npmjs.org. Icons come from [Open Icon Library](https://phil8-li.github.io/open-icon-library/), drawings from [Open Illustration](https://phil8-li.github.io/open-illustration/).

## Install

You need Node.js 24 or later and React 19. Tailwind is optional.

```sh
npm install https://codeload.github.com/phil8-li/open-design-system/tar.gz/b04d0f4884ffd5b347573ae1c07748378b5bc932 react@19 react-dom@19
```

The address names one commit, so your app and your CI get the same files. Commit your lockfile. The source previews of `EmptyState`, `ChoiceCard`, `ProposalBlock`, `DocumentLink` and the [phone patterns](docs/mobile.md#phone-patterns) require a newer revision than this install command.

## Quick start

Load one stylesheet per page, then import components.

`app.tsx`

```tsx
import "@phil8-li/open-design-system/react/primitives.css"
import { useState } from "react"
import { createRoot } from "react-dom/client"
import { Button } from "@phil8-li/open-design-system/react/button"
import { Input } from "@phil8-li/open-design-system/react/input"

function App() {
  const [name, setName] = useState("")
  const [created, setCreated] = useState("")
  return (
    <>
      <Input aria-label="Project name" value={name} onChange={event => setName(event.target.value)} />
      <Button onClick={() => setCreated(name)} disabled={!name}>Create project</Button>
      <p role="status">{created && `${created} was created`}</p>
    </>
  )
}

createRoot(document.getElementById("root")!).render(<App />)
```

In an app that you have, that is all. In an empty folder, add this `index.html`, run the two commands below, and open the file in a browser.

```html
<!doctype html>
<html lang="en">
  <meta charset="utf-8">
  <title>Projects</title>
  <link rel="stylesheet" href="app.css">
  <div id="root"></div>
  <script src="app.js"></script>
</html>
```

```sh
npm install --save-dev esbuild
npx esbuild app.tsx --bundle --jsx=automatic --outdir=.
```

This page loads 15.5 KB of JavaScript and CSS after gzip, without React. For menus, tabs, sheets or the sidebar, use `react/desktop.css`, import from `react`, and wrap your app in `AppMotionProvider`.

Add the class `dark` to `<html>` for the dark appearance.

## The main ideas

| Idea | Rule |
| --- | --- |
| Three token tiers | `--base-*` is the raw palette, `--sem-*` a role that changes in dark, and names such as `--muted` are what you use |
| One stylesheet per page | `react/button.css`, `react/primitives.css` or `react/desktop.css`. Each one contains the one before it. See [Styles](docs/STYLES.md) |
| Small entries | `react/button` loads only Button. `react` holds all desktop components. See the [API](docs/API.md) |
| Panels hold their overlays | Wrap a pane in `LayoutScope`. See [Layout](docs/LAYOUT.md) |
| State is yours | The task store holds phases and cursors, never content. See [Tasks](docs/TASKS.md) |
| Generated files are never edited | Edit the source, run `npm run build`, commit both. See [Tokens](docs/TOKENS.md) |

Other ways to use it: [host Tailwind v4 build](docs/STYLES.md#with-your-own-tailwind-build), [plain HTML and CSS](docs/ADOPTION-GUIDE.md), [mobile controls](docs/mobile.md), [Swift](docs/API.md#swift), [generated screens](docs/REGISTRY.md).

## Native iOS

With Swift 6 and iOS 18 or later, add the repository root as a Swift package. Choose `MobileUI` for native navigation, commands and feedback or `DesignTokens` for values alone. [Setup and sample app](ios/README.md).

## Limits

- One Button is 13,138 B of JavaScript and CSS after gzip, without React, when the page loads `react/button.css`. All desktop components are 128,576 B with `react/desktop.css`. See [Performance](docs/PERFORMANCE.md).
- `BrowserTabStrip` with 1,000 tabs takes about 0.14 s to mount on a fast laptop, and 9 ms to change the active tab. Only `react/large-list` draws just the rows in view.
- Tested in headless Chromium, and one component in WebKit on macOS. Not tested with a screen reader, in Safari or Firefox, or on a phone. Automated accessibility checks are not a WCAG conformance claim. See [Compatibility](docs/COMPATIBILITY.md).
- All limits and error codes, with what to do: [Limits](docs/LIMITS.md).

## Documents

- **Use it:** [API](docs/API.md) · [Styles](docs/STYLES.md) · [Layout](docs/LAYOUT.md) · [Tasks](docs/TASKS.md) · [Registry](docs/REGISTRY.md) · [Tokens](docs/TOKENS.md) · [Mobile](docs/mobile.md)
- **Design with it:** [Adoption guide](docs/ADOPTION-GUIDE.md) · [Micro-interactions](docs/MICRO-INTERACTIONS.md) · [Chat styles](docs/CHAT-DESIGN.md) · [Rules to paste for a coding agent](docs/AGENT-INSTRUCTIONS.md)
- **Run it:** [Compatibility](docs/COMPATIBILITY.md) · [Performance](docs/PERFORMANCE.md) · [Limits](docs/LIMITS.md) · [Migration](docs/MIGRATION.md) · [Troubleshooting](docs/TROUBLESHOOTING.md) · [Changelog](CHANGELOG.md)
- **Change it:** [Contributing](CONTRIBUTING.md) · [Agent guide](AGENTS.md) · [Architecture](docs/ARCHITECTURE.md) · [Tests](docs/TESTING.md) · [Handoff](docs/HANDOFF.md)

## License

[MIT](LICENSE) for original work. The [shadcn](licenses/shadcn.txt) stylesheet is MIT. [Inter](licenses/inter.txt) and [Geist Mono](licenses/geist-mono.txt) are SIL OFL 1.1, and so are Instrument Sans and Fragment Mono on the landing page. Icons follow the MIT and Lucide ISC notices of Open Icon Library.
