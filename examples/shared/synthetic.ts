/** A small generator of numbers from 0 to 1. The same seed gives the same list on each computer. */
export function seeded(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296
  }
}

export const pick = <T,>(random: () => number, values: readonly T[]) => values[Math.floor(random() * values.length)]

/** From no sentence to all of them, so that the rows have different heights. */
export const someOf = (random: () => number, sentences: readonly string[]) =>
  sentences.slice(0, Math.floor(random() * (sentences.length + 1))).join(". ")

export const count = (value: number) => value.toLocaleString("en-US")
