import { readdir, readFile } from "node:fs/promises"
import { join, resolve } from "node:path"

export const ROOT = resolve(import.meta.dirname, "..")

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

// Keep the icon library’s bundled logo out of the catalog and preview.
export async function readCatalogIcons(path) {
  return (await readJson(path)).filter(icon => icon.name !== "shared-space")
}

const validSlug = value => typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)

export async function loadCatalogSource({ root = ROOT } = {}) {
  const source = join(root, "catalog/source")
  const catalog = await readJson(join(source, "catalog.json"))
  const content = await readJson(join(source, "content.json"))
  const byKey = new Map()
  const groups = await Promise.all(catalog.groups.map(async ({ surface, title }) => {
    if (!validSlug(surface)) throw new Error("Invalid catalog surface")
    const file = "catalog/source/" + surface + ".json"
    const rows = await readJson(join(root, file))
    const folders = new Map()
    const sections = rows.map(({ component, label, folder, category, states, composes = [], note, stateNotes, ...guidance }) => {
      const key = surface + "/" + component
      if (!validSlug(component) || byKey.has(key) || !label || !folder || !guidance.summary ||
          !Array.isArray(states) || states.some(id => !validSlug(id)) || new Set(states).size !== states.length) {
        throw new Error("Invalid or duplicate catalog entry in " + file + ": " + key)
      }
      if (!folders.has(folder)) folders.set(folder, { title: folder, components: [] })
      folders.get(folder).components.push(component)
      const section = {
        surface, component, label, category, states, composes, usedBy: [], guidance,
        specimen: { file, note, stateNotes },
      }
      byKey.set(key, section)
      return section
    })
    return { surface, title, sections, folders: [...folders.values()] }
  }))
  // Derive reverse links in navigation order, independent of file read order.
  for (const group of groups) {
    for (const item of group.sections) {
      for (const key of item.composes) {
        if (!byKey.has(key)) throw new Error("Unknown component in " + item.component + ": " + key)
        byKey.get(key).usedBy.push(group.surface + "/" + item.component)
      }
    }
  }
  return { ...catalog, groups, content }
}
