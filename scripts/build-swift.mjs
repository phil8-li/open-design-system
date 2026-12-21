import { readFileSync, writeFileSync } from "node:fs"

const source = new URL("../tokens/tokens.json", import.meta.url)
const target = new URL("../tokens/DesignTokens.swift", import.meta.url)

function literal(value) {
  if (typeof value === "number" && Number.isFinite(value)) return String(value)
  if (typeof value === "string") {
    return '"' + value.replace(/[\x00-\x1f"\\]/gu, c => "\\u{" + c.codePointAt(0).toString(16) + "}") + '"'
  }
  if (Array.isArray(value) && value.every(Number.isFinite)) return "[" + value.map(literal).join(", ") + "]"
  throw new Error("Unsupported token value " + JSON.stringify(value))
}

function fields(object, indent) {
  const lines = []
  const used = new Set()
  for (const [key, value] of Object.entries(object)) {
    if (key.startsWith("$")) continue
    const name = key.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase()).replace(/^(?=\d)/, "x")
    if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(name) || used.has(name)) throw new Error("Invalid or duplicate Swift name " + key)
    used.add(name)
    if (value && typeof value === "object" && !Array.isArray(value)) {
      lines.push(indent + "public enum `" + name + "` {", ...fields(value, indent + "    "), indent + "}")
    } else {
      const type = typeof value === "number" ? "Double" : Array.isArray(value) ? "[Double]" : "String"
      lines.push(indent + "public static let `" + name + "`: " + type + " = " + literal(value))
    }
  }
  return lines
}

export function generate(tokens) {
  return [
    "// Generated from tokens/tokens.json by npm run build:swift.",
    "// Dimensions retain source units. Color expressions retain CSS syntax.",
    "public enum DesignTokens {",
    ...fields(tokens, "    "),
    "}", "",
  ].join("\n")
}

if (import.meta.main) writeFileSync(target, generate(JSON.parse(readFileSync(source, "utf8"))))
