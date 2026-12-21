import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import { generate } from "../scripts/build-swift.mjs"

test("the shipped Swift token tree matches every foundation", () => {
  const generated = generate(JSON.parse(readFileSync("tokens/tokens.json", "utf8")))
  assert.equal(generated, readFileSync("tokens/DesignTokens.swift", "utf8"))
  assert.ok(generated.includes("enum `x2xl`") || generated.includes("let `x2xl`"))
  assert.ok(generated.includes("enum `textIconPrimary`"))
})

test("Swift identifiers cannot overwrite a role or inject source", () => {
  assert.throws(() => generate({ "a-b": 1, aB: 2 }), /duplicate/)
  assert.throws(() => generate({ "x }": 1 }), /Invalid/)
  assert.throws(() => generate({ x: Infinity }), /Unsupported/)
  assert.ok(generate({ x: '"\\(x)\n' }).includes('\\u{22}\\u{5c}(x)\\u{a}'))
})
