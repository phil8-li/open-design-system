import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"

test("the optical center keeps equal auto margins above a 10% tail that shrinks first", async () => {
  const css = await readFile(new URL("../css/optical-center.css", import.meta.url), "utf8")
  assert.match(css, /\.optical-center > :only-child \{\s+flex: none;\s+margin-block: auto;/)
  assert.match(css, /\.optical-center::after \{\s+content: "";\s+flex: 0 1 10%;\s+min-block-size: 0;/)
})
