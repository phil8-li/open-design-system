import assert from "node:assert/strict"
import { fileURLToPath } from "node:url"
import test from "node:test"
import ts from "typescript"

test("the React entry exposes typed primitives to strict NodeNext consumers", () => {
  const fixture = fileURLToPath(new URL("./public-consumer.mts", import.meta.url))
  const options = {
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    target: ts.ScriptTarget.ES2023,
    strict: true,
    noEmit: true,
  }
  const host = ts.createCompilerHost(options)
  const readFile = host.readFile
  host.readFile = (name) => name === fixture ? `
    import { createElement, type ComponentProps } from "react"
    import { AppMotionProvider, Button, NavSwapStaticProvider, TabStrip } from "@phil8-li/open-design-system/react"
    const button = createElement(Button, { variant: "ghost" }, "New note")
    export const wrapped = createElement(AppMotionProvider, {
      children: createElement(NavSwapStaticProvider, { nonce: 0, children: button }),
    })
    export type TabStripProps = ComponentProps<typeof TabStrip>
    const invalid: ComponentProps<typeof Button> = {
      // @ts-expect-error Variants come from the design system.
      variant: "unregistered",
    }
  ` : readFile(name)

  const diagnostics = ts.getPreEmitDiagnostics(ts.createProgram([fixture], options, host))
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: (name) => name,
    getCurrentDirectory: () => process.cwd(),
    getNewLine: () => "\n",
  }))
})
