import { pick, seeded, someOf } from "../shared/synthetic.ts"
import type { Track } from "./playback-queue.tsx"

const FIRST = ["Quiet", "Northern", "Paper", "Slow", "Silver", "Open"]
const SECOND = ["harbor", "signal", "garden", "winter", "engine", "window", "river", "field"]
const ARTISTS = ["Field Unit", "The Lanterns", "Coastal Radio", "Ada Verse", "Low Meridian"]
const NOTES = [
  "Live recording",
  "The first minute is a field recording from a train station at night",
  "Remastered from the original tape with a longer ending",
]

/** 48 titles for all tracks, so most titles repeat. Only the id is unique. */
export function queueTracks(length: number, { seed = 11, prefix = "track" } = {}): Track[] {
  const random = seeded(seed)
  return Array.from({ length }, (_, index) => ({
    id: `${prefix}-${String(index).padStart(5, "0")}`,
    title: `${pick(random, FIRST)} ${pick(random, SECOND)}`,
    artist: pick(random, ARTISTS),
    note: someOf(random, NOTES),
    length: `${2 + Math.floor(random() * 5)}:${String(Math.floor(random() * 60)).padStart(2, "0")}`,
  }))
}
