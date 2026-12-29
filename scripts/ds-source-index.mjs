import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { dirname, join, relative, resolve } from "node:path"

export const ROOT = resolve(import.meta.dirname, "..")
export const SOURCE = join(ROOT, "reference/command-space/src/app/ds")

const JS_STRING_PREFIX_KEYWORDS = new Set([
  "return", "case", "throw", "yield", "await", "typeof", "in", "of",
  "from", "import", "export", "default", "else", "delete", "void", "new",
])

const DATA_BUNDLE_ENTRY = `
export { dsSectionLabelFor } from "./ds-section-label";
export { DS_REVIEW_RECORD, dsReviewNeedsAttention } from "./ds-review-record";
export { DS_NAV } from "./ds-nav-registry";
export { DS_GUIDANCE } from "./ds-guidance";
export { DS_FOUNDATION_PAGES } from "./ds-foundations";
export { DS_CONTENT_GROUPS } from "./ds-content-design";
export { DS_CONTENT_SOURCES, DS_CONTENT_HOUSE_SECTIONS } from "./ds-content-sources";
export { DS_CONTENT_SKILL_STEPS, DS_CONTENT_SKILL_ENTRY, DS_CONTENT_SKILL_LIMITS } from "./ds-content-skill";
export * as tokens from "./ds-token-data";
export { DS_CONSOLIDATION } from "./ds-consolidation";
export { TEAM_STATE_GROUPS } from "./studies/team-states/states";
export { DS_CONSOLIDATION_CLUSTERS } from "./ds-consolidation-clusters";
`

export async function filesUnder(root) {
  const names = await readdir(root, { withFileTypes: true })
  const nested = await Promise.all(names.map(entry => {
    const path = join(root, entry.name)
    return entry.isDirectory() ? filesUnder(path) : [path]
  }))
  return nested.flat().sort()
}

export async function readJson(path) {
  return JSON.parse(await readFile(path, "utf8"))
}

function isIdentStart(ch) {
  const code = ch.charCodeAt(0)
  return (code >= 65 && code <= 90) || (code >= 97 && code <= 122) || code === 95 || code === 36
}

function isIdentPart(ch) {
  const code = ch.charCodeAt(0)
  return isIdentStart(ch) || (code >= 48 && code <= 57) || code === 45
}

function isJsIdentPart(ch) {
  const code = ch.charCodeAt(0)
  return isIdentStart(ch) || (code >= 48 && code <= 57)
}

function isWhitespace(ch) {
  return ch === " " || ch === "\t" || ch === "\n" || ch === "\r" || ch === "\f" || ch === "\v" || ch === "\uFEFF"
}

function lineNumberAt(source, pos) {
  let line = 1
  for (let i = 0; i < pos; i++) {
    const c = source.charCodeAt(i)
    if (c === 10) line++
    else if (c === 13) {
      line++
      if (i + 1 < pos && source.charCodeAt(i + 1) === 10) i++
    }
  }
  return line
}

function skipWsAndComments(src, pos, file) {
  const len = src.length
  while (pos < len) {
    const ch = src[pos]
    if (isWhitespace(ch)) {
      pos++
      continue
    }
    if (ch === "/" && pos + 1 < len) {
      const next = src[pos + 1]
      if (next === "/") {
        pos += 2
        while (pos < len && src[pos] !== "\n" && src[pos] !== "\r") pos++
        continue
      }
      if (next === "*") {
        const start = pos
        pos += 2
        const end = src.indexOf("*/", pos)
        if (end === -1) {
          throw new Error(`Unterminated block comment in ${file}:${lineNumberAt(src, start)}`)
        }
        pos = end + 2
        continue
      }
    }
    break
  }
  return pos
}

function decodeJsEscape(src, pos, file) {
  // pos points to character immediately after '\'
  if (pos >= src.length) {
    throw new Error(`Unterminated escape sequence in ${file}:${lineNumberAt(src, pos)}`)
  }
  const ch = src[pos]
  switch (ch) {
    case "n": return { value: "\n", next: pos + 1 }
    case "r": return { value: "\r", next: pos + 1 }
    case "t": return { value: "\t", next: pos + 1 }
    case "b": return { value: "\b", next: pos + 1 }
    case "f": return { value: "\f", next: pos + 1 }
    case "v": return { value: "\v", next: pos + 1 }
    case "0": return { value: "\0", next: pos + 1 }
    case "'": return { value: "'", next: pos + 1 }
    case '"': return { value: '"', next: pos + 1 }
    case "`": return { value: "`", next: pos + 1 }
    case "\\": return { value: "\\", next: pos + 1 }
    case "\n": return { value: "", next: pos + 1 }
    case "\r": return { value: "", next: src[pos + 1] === "\n" ? pos + 2 : pos + 1 }
    case "x": {
      const hex = src.slice(pos + 1, pos + 3)
      if (!/^[0-9a-fA-F]{2}$/.test(hex)) {
        throw new Error(`Invalid hex escape in ${file}:${lineNumberAt(src, pos)}`)
      }
      return { value: String.fromCharCode(Number.parseInt(hex, 16)), next: pos + 3 }
    }
    case "u": {
      if (src[pos + 1] === "{") {
        const close = src.indexOf("}", pos + 2)
        if (close === -1) {
          throw new Error(`Unterminated unicode escape in ${file}:${lineNumberAt(src, pos)}`)
        }
        const hex = src.slice(pos + 2, close)
        if (!/^[0-9a-fA-F]+$/.test(hex)) {
          throw new Error(`Invalid unicode escape in ${file}:${lineNumberAt(src, pos)}`)
        }
        return { value: String.fromCodePoint(Number.parseInt(hex, 16)), next: close + 1 }
      }
      const hex = src.slice(pos + 1, pos + 5)
      if (!/^[0-9a-fA-F]{4}$/.test(hex)) {
        throw new Error(`Invalid unicode escape in ${file}:${lineNumberAt(src, pos)}`)
      }
      return { value: String.fromCharCode(Number.parseInt(hex, 16)), next: pos + 5 }
    }
    default:
      return { value: ch, next: pos + 1 }
  }
}

function readJsStringLiteral(src, start, file) {
  const quote = src[start]
  let pos = start + 1
  let out = ""
  const len = src.length
  while (pos < len) {
    const ch = src[pos]
    if (ch === quote) {
      return { value: out, end: pos + 1 }
    }
    if (ch === "\n" || ch === "\r") {
      throw new Error(`Unterminated string literal in ${file}:${lineNumberAt(src, start)}`)
    }
    if (ch === "\\") {
      const esc = decodeJsEscape(src, pos + 1, file)
      out += esc.value
      pos = esc.next
      continue
    }
    out += ch
    pos++
  }
  throw new Error(`Unterminated string literal in ${file}:${lineNumberAt(src, start)}`)
}

function readNoSubTemplateLiteral(src, start, file) {
  let pos = start + 1
  let out = ""
  const len = src.length
  while (pos < len) {
    const ch = src[pos]
    if (ch === "`") {
      return { value: out, end: pos + 1, hasSubstitution: false }
    }
    if (ch === "$" && src[pos + 1] === "{") {
      return { value: null, end: -1, hasSubstitution: true }
    }
    if (ch === "\\") {
      const esc = decodeJsEscape(src, pos + 1, file)
      out += esc.value
      pos = esc.next
      continue
    }
    if (ch === "\r") {
      out += "\n"
      pos += src[pos + 1] === "\n" ? 2 : 1
      continue
    }
    out += ch
    pos++
  }
  throw new Error(`Unterminated template literal in ${file}:${lineNumberAt(src, start)}`)
}

function skipTemplateLiteral(src, start, file) {
  let pos = start + 1
  const len = src.length
  while (pos < len) {
    const ch = src[pos]
    if (ch === "\\") {
      if (pos + 1 >= len) throw new Error(`Unterminated template literal in ${file}:${lineNumberAt(src, start)}`)
      pos += 2
      continue
    }
    if (ch === "`") return pos + 1
    if (ch === "$" && src[pos + 1] === "{") {
      pos = skipBalancedBraces(src, pos + 1, file)
      continue
    }
    pos++
  }
  throw new Error(`Unterminated template literal in ${file}:${lineNumberAt(src, start)}`)
}

function skipJsString(src, start, file) {
  const quote = src[start]
  let pos = start + 1
  const len = src.length
  while (pos < len) {
    const ch = src[pos]
    if (ch === "\\") {
      if (pos + 1 >= len) throw new Error(`Unterminated string literal in ${file}:${lineNumberAt(src, start)}`)
      if (src[pos + 1] === "\r" && src[pos + 2] === "\n") pos += 3
      else pos += 2
      continue
    }
    if (ch === quote) return pos + 1
    if (ch === "\n" || ch === "\r") {
      throw new Error(`Unterminated string literal in ${file}:${lineNumberAt(src, start)}`)
    }
    pos++
  }
  throw new Error(`Unterminated string literal in ${file}:${lineNumberAt(src, start)}`)
}

function skipBalancedBraces(src, openPos, file) {
  // openPos points to '{'
  let pos = openPos + 1
  let depth = 1
  const len = src.length
  while (pos < len) {
    const ch = src[pos]
    if (ch === "{") {
      depth++
      pos++
      continue
    }
    if (ch === "}") {
      depth--
      pos++
      if (depth === 0) return pos
      continue
    }
    if (ch === '"' || ch === "'") {
      pos = skipJsString(src, pos, file)
      continue
    }
    if (ch === "`") {
      pos = skipTemplateLiteral(src, pos, file)
      continue
    }
    if (ch === "/" && pos + 1 < len) {
      if (src[pos + 1] === "/") {
        pos += 2
        while (pos < len && src[pos] !== "\n" && src[pos] !== "\r") pos++
        continue
      }
      if (src[pos + 1] === "*") {
        const cStart = pos
        const end = src.indexOf("*/", pos + 2)
        if (end === -1) throw new Error(`Unterminated block comment in ${file}:${lineNumberAt(src, cStart)}`)
        pos = end + 2
        continue
      }
    }
    pos++
  }
  throw new Error(`Unterminated JSX expression in ${file}:${lineNumberAt(src, openPos)}`)
}

function parseJsxExpressionLiteral(src, openPos, closePos, file) {
  // src[openPos] === '{', src[closePos - 1] === '}'
  const innerStart = skipWsAndComments(src, openPos + 1, file)
  if (innerStart >= closePos - 1) {
    throw new Error(`Empty JSX attribute expression in ${file}:${lineNumberAt(src, openPos)}`)
  }
  const ch = src[innerStart]
  if (ch === '"' || ch === "'") {
    const parsed = readJsStringLiteral(src, innerStart, file)
    const after = skipWsAndComments(src, parsed.end, file)
    if (after === closePos - 1) return { isLiteral: true, value: parsed.value }
    return { isLiteral: false, value: "" }
  }
  if (ch === "`") {
    const parsed = readNoSubTemplateLiteral(src, innerStart, file)
    if (!parsed.hasSubstitution) {
      const after = skipWsAndComments(src, parsed.end, file)
      if (after === closePos - 1) return { isLiteral: true, value: parsed.value }
    }
    return { isLiteral: false, value: "" }
  }
  return { isLiteral: false, value: "" }
}

function readJsxStringAttribute(src, start, file) {
  // Per JSX spec, JSX string attribute literals do NOT decode backslash escapes or entities in TS value.text.
  const quote = src[start]
  const end = src.indexOf(quote, start + 1)
  if (end === -1) {
    throw new Error(`Unterminated JSX string attribute in ${file}:${lineNumberAt(src, start)}`)
  }
  return { value: src.slice(start + 1, end), end: end + 1 }
}

function parseJsxTag(src, tagStart, tagName, file) {
  // tagStart points to '<', tagName is "DsSection" or "DsState"
  let pos = tagStart + 1 + tagName.length
  const len = src.length
  const attrs = new Map()
  let selfClosing = false

  while (pos < len) {
    pos = skipWsAndComments(src, pos, file)
    if (pos >= len) {
      throw new Error(`Unterminated <${tagName}> tag in ${file}:${lineNumberAt(src, tagStart)}`)
    }
    const ch = src[pos]
    if (ch === ">") {
      pos++
      return { attrs, selfClosing: false, end: pos }
    }
    if (ch === "/" && src[pos + 1] === ">") {
      pos += 2
      return { attrs, selfClosing: true, end: pos }
    }
    if (ch === "{") {
      // Spread attribute like {...props}
      const nextPos = skipBalancedBraces(src, pos, file)
      if (tagName === "DsSection") {
        throw new Error(`Unsupported JSX spread attribute on <DsSection> in ${file}:${lineNumberAt(src, pos)}`)
      }
      pos = nextPos
      continue
    }
    if (!isIdentStart(ch)) {
      throw new Error(`Unexpected token "${ch}" in <${tagName}> tag in ${file}:${lineNumberAt(src, pos)}`)
    }
    const nameStart = pos
    pos++
    while (pos < len && (isIdentPart(src[pos]) || src[pos] === ":")) pos++
    const attrName = src.slice(nameStart, pos)
    pos = skipWsAndComments(src, pos, file)
    if (src[pos] !== "=") {
      // Boolean shorthand attribute
      if (!attrs.has(attrName)) attrs.set(attrName, { isLiteral: false, value: "" })
      continue
    }
    pos = skipWsAndComments(src, pos + 1, file)
    if (pos >= len) {
      throw new Error(`Missing value for attribute "${attrName}" on <${tagName}> in ${file}:${lineNumberAt(src, nameStart)}`)
    }
    const vch = src[pos]
    if (vch === '"' || vch === "'") {
      const parsed = readJsxStringAttribute(src, pos, file)
      if (!attrs.has(attrName)) attrs.set(attrName, { isLiteral: true, value: parsed.value })
      pos = parsed.end
    } else if (vch === "{") {
      const closePos = skipBalancedBraces(src, pos, file)
      const parsed = parseJsxExpressionLiteral(src, pos, closePos, file)
      if (tagName === "DsSection" && (attrName === "component" || attrName === "title") && !parsed.isLiteral) {
        throw new Error(`Unsupported dynamic expression for <DsSection ${attrName}={...}> in ${file}:${lineNumberAt(src, pos)}`)
      }
      if (!attrs.has(attrName)) attrs.set(attrName, parsed)
      pos = closePos
    } else {
      throw new Error(`Unsupported attribute initializer "${vch}" for "${attrName}" on <${tagName}> in ${file}:${lineNumberAt(src, pos)}`)
    }
  }
  throw new Error(`Unterminated <${tagName}> tag in ${file}:${lineNumberAt(src, tagStart)}`)
}

function isJsStringStart(src, pos) {
  if (pos === 0) return true
  const prev = src[pos - 1]
  // Immediately after alphanumeric/underscore/close-paren/close-bracket is e.g. English apostrophe "don't"
  if (isJsIdentPart(prev)) return false
  let i = pos - 1
  while (i >= 0 && isWhitespace(src[i])) i--
  if (i < 0) return true
  const ch = src[i]
  if ("=([,{:;?!+-&|^*%<>~".includes(ch)) return true
  if (isJsIdentPart(ch)) {
    let start = i
    while (start > 0 && isJsIdentPart(src[start - 1])) start--
    const word = src.slice(start, i + 1)
    return JS_STRING_PREFIX_KEYWORDS.has(word)
  }
  return false
}

function createLineCounter(source) {
  let lastPos = 0
  let line = 1
  return pos => {
    if (pos < lastPos) {
      lastPos = 0
      line = 1
    }
    for (let i = lastPos; i < pos; i++) {
      const c = source.charCodeAt(i)
      if (c === 10) line++
      else if (c === 13) {
        line++
        if (i + 1 < pos && source.charCodeAt(i + 1) === 10) i++
      }
    }
    lastPos = pos
    return line
  }
}

export function extractSpecimens(file, body, sourceRoot = SOURCE) {
  const found = []
  const sectionStack = []
  const relFile = relative(sourceRoot, file)
  const lineAt = createLineCounter(body)
  const len = body.length
  let pos = 0

  while (pos < len) {
    const code = body.charCodeAt(pos)

    // '/' (47) — comments
    if (code === 47 && pos + 1 < len) {
      const next = body.charCodeAt(pos + 1)
      if (next === 47 && (pos === 0 || body.charCodeAt(pos - 1) !== 58)) {
        const nl = body.indexOf("\n", pos + 2)
        pos = nl === -1 ? len : nl + 1
        continue
      }
      if (next === 42) {
        const end = body.indexOf("*/", pos + 2)
        if (end === -1) {
          throw new Error(`Unterminated block comment in ${relFile}:${lineAt(pos)}`)
        }
        pos = end + 2
        continue
      }
      pos++
      continue
    }

    // '"' (34) or "'" (39) — JS strings
    if (code === 34 || code === 39) {
      if (isJsStringStart(body, pos)) {
        pos = skipJsString(body, pos, relFile)
        continue
      }
      pos++
      continue
    }

    // '`' (96) — template literals
    if (code === 96) {
      pos = skipTemplateLiteral(body, pos, relFile)
      continue
    }

    // '<' (60) — JSX tags of interest
    if (code === 60) {
      const next = body.charCodeAt(pos + 1)
      // 'D' (68) for <DsSection / <DsState
      if (next === 68) {
        if (body.startsWith("<DsSection", pos)) {
          const after = body[pos + 10]
          if (after === undefined || isWhitespace(after) || after === ">" || after === "/") {
            const line = lineAt(pos)
            const parsed = parseJsxTag(body, pos, "DsSection", relFile)
            const id = parsed.attrs.get("component")?.value ?? ""
            const entry = id ? {
              id,
              title: parsed.attrs.get("title")?.value ?? "",
              note: parsed.attrs.get("note")?.value ?? "",
              stateNotes: {},
              file: relFile,
              line,
            } : null
            if (entry) found.push(entry)
            if (!parsed.selfClosing) sectionStack.push(entry)
            pos = parsed.end
            continue
          }
        } else if (body.startsWith("<DsState", pos)) {
          const after = body[pos + 8]
          if (after === undefined || isWhitespace(after) || after === ">" || after === "/") {
            const parsed = parseJsxTag(body, pos, "DsState", relFile)
            if (sectionStack.length > 0) {
              const key = parsed.attrs.get("state")?.value ?? ""
              const note = parsed.attrs.get("note")?.value ?? ""
              if (key && note) {
                for (const sec of sectionStack) {
                  if (sec) sec.stateNotes[key] = note
                }
              }
            }
            pos = parsed.end
            continue
          }
        }
      } else if (next === 47 && body.startsWith("</DsSection", pos)) {
        const after = body[pos + 11]
        if (after === ">" || (after !== undefined && isWhitespace(after))) {
          const closeEnd = skipWsAndComments(body, pos + 11, relFile)
          if (body[closeEnd] !== ">") {
            throw new Error(`Malformed </DsSection> closing tag in ${relFile}:${lineAt(pos)}`)
          }
          if (sectionStack.length === 0) {
            throw new Error(`Unexpected </DsSection> without opening tag in ${relFile}:${lineAt(pos)}`)
          }
          sectionStack.pop()
          pos = closeEnd + 1
          continue
        }
      }
    }

    pos++
  }

  if (sectionStack.length > 0) {
    const top = sectionStack.at(-1)
    throw new Error(`Unterminated <DsSection> element in ${relFile}:${top?.line ?? 1}`)
  }

  return found
}

function skipTypeAnnotationToEquals(src, start, file) {
  // Scans from ':' after variable name until top-level '=' (respecting nested brackets/generics/strings/comments)
  let pos = start
  let paren = 0
  let bracket = 0
  let brace = 0
  let angle = 0
  const len = src.length
  while (pos < len) {
    pos = skipWsAndComments(src, pos, file)
    if (pos >= len) break
    const ch = src[pos]
    if (ch === '"' || ch === "'") {
      pos = skipJsString(src, pos, file)
      continue
    }
    if (ch === "`") {
      pos = skipTemplateLiteral(src, pos, file)
      continue
    }
    if (ch === "=" && src[pos + 1] !== ">" && paren === 0 && bracket === 0 && brace === 0 && angle === 0) {
      return pos
    }
    if (ch === "(") paren++
    else if (ch === ")") paren = Math.max(0, paren - 1)
    else if (ch === "[") bracket++
    else if (ch === "]") bracket = Math.max(0, bracket - 1)
    else if (ch === "{") brace++
    else if (ch === "}") brace = Math.max(0, brace - 1)
    else if (ch === "<") angle++
    else if (ch === ">" && src[pos - 1] !== "=") angle = Math.max(0, angle - 1)
    pos++
  }
  return -1
}

function parseFixtureObject(src, start, path) {
  // src[start] === '{'
  let pos = start + 1
  const obj = {}
  const len = src.length
  while (pos < len) {
    pos = skipWsAndComments(src, pos, path)
    if (pos >= len) throw new Error(`Unterminated fixture object in ${path}`)
    if (src[pos] === "}") return { value: obj, end: pos + 1 }

    // Property key
    let key
    const ch = src[pos]
    if (ch === '"' || ch === "'") {
      const parsed = readJsStringLiteral(src, pos, path)
      key = parsed.value
      pos = parsed.end
    } else if (isIdentStart(ch)) {
      const keyStart = pos
      pos++
      while (pos < len && isJsIdentPart(src[pos])) pos++
      key = src.slice(keyStart, pos)
    } else {
      throw new Error("Expected fixture property in " + path)
    }

    pos = skipWsAndComments(src, pos, path)
    if (src[pos] !== ":") throw new Error("Expected fixture property in " + path)
    pos = skipWsAndComments(src, pos + 1, path)
    if (pos >= len) throw new Error("Unexpected fixture value in " + path)

    // Property value: string literal, no-sub template literal, or `true`
    const vch = src[pos]
    if (vch === '"' || vch === "'") {
      const parsed = readJsStringLiteral(src, pos, path)
      obj[key] = parsed.value
      pos = parsed.end
    } else if (vch === "`") {
      const parsed = readNoSubTemplateLiteral(src, pos, path)
      if (parsed.hasSubstitution) throw new Error("Unexpected fixture value in " + path)
      obj[key] = parsed.value
      pos = parsed.end
    } else if (src.startsWith("true", pos) && !isJsIdentPart(src[pos + 4] ?? " ")) {
      obj[key] = true
      pos += 4
    } else {
      throw new Error("Unexpected fixture value in " + path)
    }

    pos = skipWsAndComments(src, pos, path)
    if (src[pos] === ",") {
      pos++
      continue
    }
    if (src[pos] === "}") return { value: obj, end: pos + 1 }
    throw new Error("Expected fixture property in " + path)
  }
  throw new Error(`Unterminated fixture object in ${path}`)
}

export async function readLiteralList(path, listName, sourceRoot = SOURCE) {
  const source = await readFile(join(sourceRoot, path), "utf8")
  const len = source.length
  let pos = 0
  let braceDepth = 0

  while (pos < len) {
    pos = skipWsAndComments(source, pos, path)
    if (pos >= len) break
    const ch = source[pos]
    if (ch === '"' || ch === "'") {
      if (isJsStringStart(source, pos)) {
        pos = skipJsString(source, pos, path)
        continue
      }
      pos++
      continue
    }
    if (ch === "`") {
      pos = skipTemplateLiteral(source, pos, path)
      continue
    }
    if (ch === "{") {
      braceDepth++
      pos++
      continue
    }
    if (ch === "}") {
      braceDepth = Math.max(0, braceDepth - 1)
      pos++
      continue
    }

    if (braceDepth === 0 && isIdentStart(ch)) {
      const wordStart = pos
      pos++
      while (pos < len && isJsIdentPart(source[pos])) pos++
      const word = source.slice(wordStart, pos)
      if (word === "const" || word === "let" || word === "var") {
        let cur = skipWsAndComments(source, pos, path)
        const nameStart = cur
        if (cur < len && isIdentStart(source[cur])) {
          cur++
          while (cur < len && isJsIdentPart(source[cur])) cur++
          const declName = source.slice(nameStart, cur)
          if (declName === listName) {
            cur = skipWsAndComments(source, cur, path)
            if (source[cur] === ":") {
              cur = skipTypeAnnotationToEquals(source, cur + 1, path)
              if (cur === -1) throw new Error("Missing fixture array in " + path)
            }
            if (source[cur] !== "=") continue
            cur = skipWsAndComments(source, cur + 1, path)
            if (source[cur] !== "[") continue
            cur++
            const items = []
            while (cur < len) {
              cur = skipWsAndComments(source, cur, path)
              if (cur >= len) throw new Error(`Unterminated fixture array in ${path}`)
              if (source[cur] === "]") return items
              if (source[cur] !== "{") throw new Error("Expected fixture object in " + path)
              const parsed = parseFixtureObject(source, cur, path)
              items.push(parsed.value)
              cur = skipWsAndComments(source, parsed.end, path)
              if (source[cur] === ",") {
                cur++
                continue
              }
              if (source[cur] === "]") return items
              throw new Error("Expected fixture object in " + path)
            }
            throw new Error(`Unterminated fixture array in ${path}`)
          }
        }
      }
      continue
    }
    pos++
  }

  throw new Error("Missing fixture array in " + path)
}

function evalCjsModule(code, sourceRoot) {
  const filename = join(sourceRoot, "__catalog_data__.cjs")
  const req = createRequire(filename)
  const mod = { exports: {} }
  const fn = new Function("require", "module", "exports", "__filename", "__dirname", code)
  fn(req, mod, mod.exports, filename, sourceRoot)
  return mod.exports
}

async function loadDataBundle(sourceRoot, cacheDir, dataBundleKey) {
  const cacheFile = cacheDir ? join(cacheDir, "data-bundle.cjs") : null
  const header = dataBundleKey ? `// ods-data-key:${dataBundleKey}\n` : null

  if (cacheFile && header) {
    try {
      const cached = await readFile(cacheFile, "utf8")
      if (cached.startsWith(header)) {
        return evalCjsModule(cached.slice(header.length), sourceRoot)
      }
    } catch (error) {
      if (error.code !== "ENOENT") throw error
    }
  }

  const { build } = await import("esbuild")
  const result = await build({
    stdin: { resolveDir: sourceRoot, contents: DATA_BUNDLE_ENTRY },
    write: false,
    bundle: true,
    format: "cjs",
    platform: "node",
  })
  const code = result.outputFiles[0].text

  if (cacheFile && header) {
    await mkdir(dirname(cacheFile), { recursive: true })
    const tmp = `${cacheFile}.tmp.${process.pid}`
    await writeFile(tmp, header + code)
    await rename(tmp, cacheFile)
  }

  return evalCjsModule(code, sourceRoot)
}

export async function loadCatalogSource({
  root = ROOT,
  cacheDir,
  sectionCache,
  pageCache,
  voiceCache,
  dataBundleKey,
  files: providedFiles,
} = {}) {
  const sourceRoot = join(root, "reference/command-space/src/app/ds")

  const [data, files, voice] = await Promise.all([
    loadDataBundle(sourceRoot, cacheDir, dataBundleKey),
    providedFiles ? Promise.resolve(providedFiles) : filesUnder(sourceRoot),
    voiceCache !== undefined
      ? Promise.resolve(voiceCache)
      : readLiteralList("studies/voice-input/states.tsx", "states", sourceRoot),
  ])

  const pageFiles = files.filter(file => file.endsWith("/page.tsx"))
  const sectionFiles = files.filter(file => file.includes("/sections/") && file.endsWith(".tsx"))

  const [pages, specimensNested] = await Promise.all([
    Promise.all(pageFiles.map(async file => {
      const rel = relative(sourceRoot, file)
      const cached = pageCache?.get?.(rel)
      if (cached) return cached
      const path = relative(sourceRoot, dirname(file))
      const body = await readFile(file, "utf8")
      const title = body.match(/title:\s*"([^"·]+)(?:\s*·[^"]*)?"/)?.[1].trim()
      const page = { route: path ? "/ds/" + path : "/ds", file: rel, title }
      pageCache?.set?.(rel, page)
      return page
    })),
    Promise.all(sectionFiles.map(async file => {
      const rel = relative(sourceRoot, file)
      const cached = sectionCache?.get?.(rel)
      if (cached) return cached
      const extracted = extractSpecimens(file, await readFile(file, "utf8"), sourceRoot)
      sectionCache?.set?.(rel, extracted)
      return extracted
    })),
  ])

  const specimens = specimensNested.flat()
  const byIdAndTitle = new Map()
  const byId = new Map()
  for (const specimen of specimens) {
    const pairKey = specimen.id + "\0" + specimen.title
    if (!byIdAndTitle.has(pairKey)) byIdAndTitle.set(pairKey, specimen)
    if (!byId.has(specimen.id)) byId.set(specimen.id, specimen)
  }

  const groups = data.DS_NAV.map(group => ({
    ...group,
    sections: group.sections.map(section => ({
      ...section,
      label: data.dsSectionLabelFor(section),
      specimen: byIdAndTitle.get(section.component + "\0" + section.title)
        ?? byId.get(section.component)
        ?? null,
      guidance: data.DS_GUIDANCE[group.surface + "/" + section.component] ?? null,
    })),
  }))

  // Public additions live outside the frozen reference.
  const ui = groups.find(group => group.surface === "ui")
  const folder = ui.folders.find(folder => folder.components.includes("skeleton"))
  ui.folders = ui.folders.map(item => item === folder
    ? { ...item, components: [...item.components, "empty-state"] }
    : item)
  const afterSkeleton = ui.sections.findIndex(item => item.component === "skeleton") + 1
  ui.sections.splice(afterSkeleton, 0, {
    surface: "ui", component: "empty-state", title: "Empty state", label: "Empty state",
    category: "Feedback & Status", folder: folder.title, composes: ["ui/button"], usedBy: [],
    states: ["page", "compact", "pending"],
    specimen: {
      file: "src/components/ui/empty-state.tsx",
      stateNotes: {
        page: "Center the group slightly above the middle. A decorative drawing can sit above the heading.",
        compact: "Use small text without a drawing inside a panel, list or dialog.",
        pending: "Keep the heading visible. Hide the sentence and action while reserving their space.",
      },
    },
    guidance: {
      summary: "Explain why a page or list is empty and what to do next.",
      usage: {
        use: ["A notes page has no notes yet.", "A folder is empty after its last note moved."],
        avoid: ["Notes are still loading or a request failed.", "A drop target needs a dashed frame."],
      },
      placement: [
        "Write one short heading and at most one sentence. Offer one action only when it helps.",
        "Use “No notes yet” with “Create note”. Avoid vague headings like “Nothing here” and competing actions.",
      ],
      implementation: [
        "Import EmptyState from @phil8-li/open-design-system/react/empty-state and load react/primitives.css.",
        "Pass a decorative drawing that fills a 160 × 120 px slot on a page. The app supplies the artwork.",
        "Keep body and action supplied while pending. Use action.busy while the action runs.",
      ],
      accessibility: {
        keyboard: [{ keys: "Enter or Space", result: "Activate the focused button." }],
        semantics: ["Choose h2, h3 or p to fit the surrounding content. Keep interactive content out of the sentence and drawing."],
      },
    },
  })

  const button = ui.sections.find(item => item.component === "button")
  button.usedBy = [...button.usedBy, "ui/empty-state"]

  const additions = [
    {
      surface: "ui", component: "proposal-block", title: "Proposal block", label: "Proposal block",
      category: "Feedback & Status", folder: "Containers", composes: ["ui/button"], usedBy: [],
      states: ["ready", "working", "done", "edited", "already", "conflict", "failed", "unavailable"],
      specimen: { file: "catalog/specimens/ui-proposal-block.mjs", note: "Use ProposalBlock with the desktop stylesheet." },
      guidance: {
        summary: "Review suggested text, to-dos and tables before applying changes.",
        usage: { use: ["Approve a suggested checklist or review a table before insertion."], avoid: ["The content needs inline editing."] },
        interaction: [{ trigger: "Apply", result: "Keep the preview while working. Show a receipt with Undo until edited. Offer Refresh for conflicts and Retry for other failures." }],
        implementation: ["Pass the proposal state, folder choices and actions from the host. Use a distinct label for each proposal."],
        accessibility: { keyboard: [{ keys: "Enter or Space", result: "Run the focused action." }], semantics: ["Status changes are announced. To-dos are read-only."] },
      },
    },
    {
      surface: "ui", component: "document-link", title: "Document link", label: "Document link",
      category: "Navigation", folder: "Rows & headings", composes: ["ui/dropdown-menu"], usedBy: [],
      states: ["empty", "single", "multiple", "archived", "open"],
      specimen: { file: "catalog/specimens/ui-document-link.mjs", note: "Use DocumentLink with the desktop stylesheet." },
      guidance: {
        summary: "Open a related document from a list row or pick one from a header.",
        usage: { use: ["Link to source material from a list or a detail view."], avoid: ["A parent link already covers this area."] },
        placement: ["Keep 44 px clear from the top of the caption. Place row actions beside the link."],
        implementation: ["Pass distinct destinations in display order. Provide a fallback when there are no linked documents."],
        interaction: [{ trigger: "Row", result: "Open the first document." }, { trigger: "Header", result: "Choose from multiple documents." }],
        accessibility: { keyboard: [{ keys: "Enter", result: "Open the link or menu." }, { keys: "Arrow keys", result: "Move through documents." }, { keys: "Escape", result: "Close the menu." }], semantics: ["The name includes the full title, archive status and additional count."] },
      },
    },
  ]
  ui.sections.push(...additions)
  ui.folders = ui.folders.map(folder => ({
    ...folder,
    components: [...folder.components, ...additions.filter(item => item.folder === folder.title).map(item => item.component)],
  }))

  return {
    groups,
    pages,
    reviews: data.DS_REVIEW_RECORD,
    pendingReviews: data.DS_CONSOLIDATION_CLUSTERS.filter(cluster => cluster.members.some(data.dsReviewNeedsAttention)).length,
    foundations: data.DS_FOUNDATION_PAGES,
    content: data.DS_CONTENT_GROUPS,
    contentSources: data.DS_CONTENT_SOURCES,
    contentHouse: data.DS_CONTENT_HOUSE_SECTIONS,
    contentSkill: { steps: data.DS_CONTENT_SKILL_STEPS, entry: data.DS_CONTENT_SKILL_ENTRY, limits: data.DS_CONTENT_SKILL_LIMITS },
    consolidation: data.DS_CONSOLIDATION_CLUSTERS,
    candidates: data.DS_CONSOLIDATION,
    tokens: data.tokens,
    team: data.TEAM_STATE_GROUPS,
    voice,
    files: files.map(file => relative(sourceRoot, file)),
  }
}
