import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { hash } from "node:crypto"
import { existsSync, readFileSync } from "node:fs"
import test from "node:test"

test("tracked paths and text use public names", () => {
  const blocked = new Set([
    "11e9d41d9ff101db5bb20a9a4b597e4125a7025f1aadac56ad1628c6b3129278",
    "2969ddedfd9ef9db9b217ec2d5097ddcc0fba10cf44faf3b0c4132e8f092be0b",
  ])
  function check(text, path) {
    const words = text.normalize("NFKC").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().match(/[a-z]+/g) ?? []
    for (const [i, word] of words.entries()) {
      for (const key of [word, (words[i - 1] ?? "") + word]) {
        if (key.length === 8 || key.length === 12) assert.ok(!blocked.has(hash("sha256", key)), path)
      }
    }
  }
  for (const path of execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { encoding: "utf8" }).split("\0")) {
    if (!path || !existsSync(path)) continue // Unstaged deletions still appear in the index.
    check(path, path)
    const bytes = readFileSync(path)
    if (!bytes.includes(0)) check(bytes.toString(), path)
  }
})
