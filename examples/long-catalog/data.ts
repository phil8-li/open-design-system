import { pick, seeded, someOf } from "../shared/synthetic.ts"
import type { CatalogItem } from "./long-catalog.tsx"

const MATERIALS = ["Oak", "Linen", "Steel", "Glass", "Cork", "Wool", "Clay", "Paper"]
const THINGS = ["shelf", "lamp", "bowl", "chair", "basket", "frame", "tray", "clock", "vase", "stool"]
const DETAILS = [
  "Ships flat",
  "The finish comes in four tones and can be sanded and oiled again at home",
  "Made to order, so allow three weeks",
  "Pairs with the wall rail and with the two smaller sizes from the same series",
]

/** 80 labels for all items, so most labels repeat. Only the id is unique. */
export function catalogItems(length: number, { seed = 7, prefix = "item" } = {}): CatalogItem[] {
  const random = seeded(seed)
  return Array.from({ length }, (_, index) => ({
    id: `${prefix}-${String(index).padStart(5, "0")}`,
    label: `${pick(random, MATERIALS)} ${pick(random, THINGS)}`,
    detail: someOf(random, DETAILS),
    favorite: false,
  }))
}
