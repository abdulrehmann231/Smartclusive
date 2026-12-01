export interface Box { x0: number; y0: number; x1: number; y1: number; hands: number }
export interface Square { x: number; y: number; side: number }

/** Letters signed with two hands in the bundled reference photos. */
export const TWO_HANDED = new Set('ABDFGHKMNPQSTWXY')

export function handsBox(hands: { x: number; y: number }[][], width: number, height: number): Box | null {
  const points = hands.flat()
  if (!points.length) return null
  const xs = points.map(p => p.x * width), ys = points.map(p => p.y * height)
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), hands: hands.length }
}

/** Square around the box; `margin` is its side relative to the longer box side. */
export function squareAround(b: Box, margin: number): Square {
  const side = Math.max(b.x1 - b.x0, b.y1 - b.y0) * margin
  return { x: (b.x0 + b.x1) / 2 - side / 2, y: (b.y0 + b.y1) / 2 - side / 2, side }
}

const KEEP_MS = 500

/**
 * Hands that touch are often tracked as one or none for a moment, so a recent
 * box is kept briefly instead of cutting a hand off.
 */
export class HandBoxMemory {
  private last: Box | null = null
  private at = -Infinity

  update(box: Box | null, now: number): Box | null {
    const recent = this.last && now - this.at <= KEEP_MS ? this.last : null
    if (recent && (!box || box.hands < recent.hands)) return recent
    if (box) {
      this.last = box
      this.at = now
    } else this.last = null
    return box
  }
}

/** Average class probabilities over the last few frames. */
export class ProbabilityAverage {
  private rows: number[][] = []
  constructor(private readonly size: number) {}

  add(row: number[]): number[] {
    this.rows.push(row)
    if (this.rows.length > this.size) this.rows.shift()
    return row.map((_, i) => this.rows.reduce((s, r) => s + r[i], 0) / this.rows.length)
  }

  clear() { this.rows = [] }
}
