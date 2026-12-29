import { pick, seeded } from "../shared/synthetic.ts"

export type ReadingNote = Readonly<{
  id: string
  index: number
  title: string
  topic: string
  date: string
  excerpt: string
}>

const TOPICS = [
  "Maps",
  "Weather",
  "Travel",
  "Botany",
  "History",
  "Releases",
  "Design",
  "Sailing",
  "Astronomy",
  "Essays",
  "Architecture",
  "Geology",
] as const

const SENTENCES = [
  "Saved a brief summary after finishing the opening chapter.",
  "Compare the seasonal rainfall table with last winter's coastal station log.",
  "The route skirts the eastern ridge and keeps steady daylight across the afternoon crossing.",
  "Revisit the revised appendix once the updated index and diagram notes are published.",
] as const

export function makeReadingNotes(total: number, seed = 2026): ReadingNote[] {
  const random = seeded(seed)
  const notes = new Array<ReadingNote>(total)
  for (let i = 0; i < total; i++) {
    const lines = Math.floor(random() * (SENTENCES.length))
    const month = String(1 + (i % 12)).padStart(2, "0")
    const day = String(1 + ((i * 7) % 28)).padStart(2, "0")
    notes[i] = {
      id: `note-${String(i + 1).padStart(6, "0")}`,
      index: i + 1,
      title: `Reading note ${i + 1}`,
      topic: pick(random, TOPICS),
      date: `2025-${month}-${day}`,
      excerpt: lines === 0 ? "" : SENTENCES.slice(0, lines).join(" "),
    }
  }
  return notes
}
