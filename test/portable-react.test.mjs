import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { build } from "esbuild"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import ts from "typescript"
import * as reactEntry from "@phil8-li/open-design-system/react"

const root = fileURLToPath(new URL("../", import.meta.url))
const manifest = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"))
const portable = {
  button: ["Button", "buttonVariants"],
  cell: ["Cell", "CellLeading", "CellText", "CellTrailing"],
  "empty-state": ["EmptyState"],
  input: ["Input"],
  separator: ["Separator"],
  skeleton: ["Skeleton", "SKELETON_SHAPE_CLASS"],
  textarea: ["Textarea"],
}

test("portable React entries share the existing primitive implementations", async () => {
  for (const [entry, names] of Object.entries(portable)) {
    const standalone = await import(`${manifest.name}/react/${entry}`)
    assert.deepEqual(Object.keys(standalone).sort(), [...names].sort(), entry)
    for (const name of names) assert.equal(standalone[name], reactEntry[name], name)
  }
  const { Button } = await import("@phil8-li/open-design-system/react/button")
  assert.equal(typeof Button, "function")
  const markup = renderToStaticMarkup(createElement(Button, { asChild: true, variant: "secondary" },
    createElement("a", { href: "#notes" }, "Create note")))
  assert.match(markup, /<a(?=[^>]*href="#notes")(?=[^>]*data-slot="button")(?=[^>]*data-variant="secondary")[^>]*>Create note<\/a>/u)
})

test("a Button-only bundle keeps just its own external dependencies", async () => {
  const { metafile } = await build({
    stdin: {
      contents: 'export { Button } from "@phil8-li/open-design-system/react/button"',
      resolveDir: root,
    },
    bundle: true,
    write: false,
    format: "esm",
    platform: "browser",
    metafile: true,
    external: [...Object.keys(manifest.dependencies), ...Object.keys(manifest.peerDependencies)],
  })
  assert.ok(Object.keys(metafile.inputs).some(name => name.endsWith("dist/react/button.js")))
  const imports = new Set(Object.values(metafile.outputs)
    .flatMap(output => output.imports.filter(item => item.external).map(item => item.path)))
  assert.deepEqual(imports, new Set([
    "class-variance-authority", "clsx", "radix-ui", "react/jsx-runtime", "tailwind-merge",
  ]))
})

test("portable entry declarations work in a strict NodeNext consumer", () => {
  const fixture = fileURLToPath(new URL("./portable-react-consumer.mts", import.meta.url))
  const options = {
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    target: ts.ScriptTarget.ES2023,
    strict: true,
    noEmit: true,
  }
  const host = ts.createCompilerHost(options)
  const readFile = host.readFile
  host.readFile = name => name === fixture ? `
    import { createElement, type ComponentProps } from "react"
    import { Button as SharedButton } from "@phil8-li/open-design-system/react"
    import { Button, buttonVariants } from "@phil8-li/open-design-system/react/button"
    import { Cell, type CellType } from "@phil8-li/open-design-system/react/cell"
    import { EmptyState, type EmptyStateAction } from "@phil8-li/open-design-system/react/empty-state"
    import { Input } from "@phil8-li/open-design-system/react/input"
    import { Separator } from "@phil8-li/open-design-system/react/separator"
    import { Skeleton, type SkeletonShape } from "@phil8-li/open-design-system/react/skeleton"
    import { Textarea } from "@phil8-li/open-design-system/react/textarea"
    const action: EmptyStateAction = { label: "Create note", onAction() {} }
    createElement(EmptyState, { heading: "No notes yet", action, as: "h2", layout: "page" })
    // @ts-expect-error Only one action is allowed.
    createElement(EmptyState, { heading: "No notes yet", action: [action, action] })
    const shared: typeof SharedButton = Button
    const portable: typeof Button = SharedButton
    const props: ComponentProps<typeof Button> = { variant: "ghost", iconTone: "trailing" }
    createElement(Button, props, "New note")
    const classes: string = buttonVariants({ variant: "ghost" })
    const cell: CellType = "List cell"
    const parts: [typeof Cell, typeof Input, typeof Separator, typeof Skeleton, typeof Textarea] =
      [Cell, Input, Separator, Skeleton, Textarea]
    const invalid: ComponentProps<typeof Button> = {
      // @ts-expect-error Variants come from the design system.
      variant: "unregistered",
    }
    export type Shape = SkeletonShape
  ` : readFile(name)
  const diagnostics = ts.getPreEmitDiagnostics(ts.createProgram([fixture], options, host))
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: name => name,
    getCurrentDirectory: () => root,
    getNewLine: () => "\n",
  }))
})
