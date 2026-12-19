import type { SignKind } from '../api/types'
import type { SignProgress, SignSession } from './signService'
import { createHandFinder, type HandFrame } from './hands'
import { HandBoxMemory, ProbabilityAverage, TWO_HANDED, handsBox, squareAround } from './handRegion'
import { bisindoFrameContext, bisindoProbabilities, lenientLetter, loadBisindoModel, rankBisindo } from './bisindo'

const STABLE_FRAMES = 3
const HOLD_MS = 250
const MAX_GAP_MS = 1000
const RELEASE_MS = 300
// Right after a letter is accepted the hands are still in the old pose.
const SWITCH_GRACE_MS = 2000

/** Hold logic: a letter counts once it is seen for a few frames in a row. */
export class SignVerifier {
  private index = 0
  private stable = 0
  private since = 0
  private lastTime = -Infinity
  private needsRelease = false
  private releaseSince: number | null = null
  private lastAccepted: string | null = null
  private acceptedAt = -Infinity
  private feedback: SignProgress['feedback'] = 'ready'
  private readonly units: string[]
  private readonly target: string

  constructor(target: string) {
    this.target = target.toUpperCase()
    this.units = this.target.replace(/[^A-Z0-9]/g, '').split('').filter(Boolean)
  }

  state(): SignProgress {
    const complete = this.index >= this.units.length
    return {
      target: this.target,
      matched: this.units.slice(0, this.index),
      expected: complete ? null : this.units[this.index],
      complete,
      feedback: this.feedback,
    }
  }

  update(letter: string | null, now: number): SignProgress {
    if (this.index >= this.units.length) return this.state()
    if (now - this.lastTime > MAX_GAP_MS) {
      this.stable = 0
      this.releaseSince = null
    }
    this.lastTime = now
    const expected = this.units[this.index]
    if (this.needsRelease) {
      this.stable = 0
      this.feedback = 'release_hand'
      if (letter === expected) this.releaseSince = null
      else {
        this.releaseSince ??= now
        if (now - this.releaseSince >= RELEASE_MS) {
          this.needsRelease = false
          this.feedback = 'ready'
        }
      }
      return this.state()
    }
    if (letter !== expected) {
      this.stable = 0
      const switching = letter === this.lastAccepted && now - this.acceptedAt < SWITCH_GRACE_MS
      this.feedback = letter === null ? 'uncertain' : switching ? 'accepted' : 'different_sign'
      return this.state()
    }
    if (this.stable === 0) this.since = now
    this.stable++
    this.feedback = 'hold'
    if (this.stable >= STABLE_FRAMES && now - this.since >= HOLD_MS) {
      this.lastAccepted = letter
      this.acceptedAt = now
      this.index++
      this.stable = 0
      this.needsRelease = this.units[this.index] === letter
      this.releaseSince = null
      this.feedback = this.index >= this.units.length ? 'complete' : this.needsRelease ? 'release_hand' : 'accepted'
    }
    return this.state()
  }
}

// Two crop sizes around the hands are averaged; chosen on 156 photos at three distances.
const MARGINS = [1.4, 1.8]
const HAND_THRESHOLD = 0.55
const HAND_MARGIN = 0.15
const SMOOTH_FRAMES = 4

type HandFinder = (image: HTMLImageElement) => HandFrame

class BisindoSession implements SignSession {
  private stopped = false
  private progress: SignProgress
  private readonly verifier: SignVerifier
  private readonly ctx = bisindoFrameContext()
  private readonly boxes = new HandBoxMemory()
  private readonly average = new ProbabilityAverage(SMOOTH_FRAMES)
  private readonly pixel = document.createElement('canvas')

  constructor(target: string, private readonly model: Awaited<ReturnType<typeof loadBisindoModel>>, private readonly find: HandFinder | null) {
    this.verifier = new SignVerifier(target)
    this.progress = this.verifier.state()
    this.pixel.width = this.pixel.height = 1
  }

  state() { return this.progress }

  private meanColor(image: HTMLImageElement) {
    const ctx = this.pixel.getContext('2d', { willReadFrequently: true })
    if (!ctx) return '#888'
    ctx.drawImage(image, 0, 0, 1, 1)
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
    return `rgb(${r}, ${g}, ${b})`
  }

  async sendFrame(dataUrl: string): Promise<SignProgress> {
    if (this.stopped) return this.progress
    const image = new Image()
    image.src = dataUrl
    await image.decode()
    if (this.stopped) return this.progress
    const width = image.naturalWidth, height = image.naturalHeight
    const found = this.find?.(image)
    const now = performance.now()
    const box = found ? this.boxes.update(handsBox(found.hands, width, height), now) : null
    let result: ReturnType<typeof rankBisindo>
    if (box) {
      const fill = this.meanColor(image)
      const rows: number[][] = []
      for (const margin of MARGINS) {
        const { x, y, side } = squareAround(box, margin)
        rows.push(await bisindoProbabilities(this.model, image, this.ctx, { x, y, width: side, height: side }, fill))
      }
      const mean = rows[0].map((_, i) => rows.reduce((s, r) => s + r[i], 0) / rows.length)
      const smoothed = this.average.add(mean)
      result = rankBisindo(smoothed, HAND_THRESHOLD, HAND_MARGIN)
      result = { ...result, letter: lenientLetter(smoothed, result.letter, this.progress.expected ?? null) }
    } else {
      // Hand tracking can miss touching hands: fall back to the center of the frame, with the strict threshold.
      this.average.clear()
      const side = Math.min(width, height)
      result = rankBisindo(await bisindoProbabilities(this.model, image, this.ctx,
        { x: (width - side) / 2, y: (height - side) / 2, width: side, height: side }))
    }
    if (this.stopped) return this.progress
    const before = this.progress.matched.length
    const state = this.verifier.update(result.letter, now)
    if (state.matched.length !== before) this.average.clear()
    const visible = found?.hands.length ?? 0
    const feedback = state.feedback === 'uncertain' && found && !box ? 'no_hand' as const : state.feedback
    this.progress = {
      ...state, feedback, candidates: box ? result.candidates : [], luma: found?.luma,
      hands: found?.hands, frameWidth: width, frameHeight: height,
      needsSecondHand: visible === 1 && !!state.expected && TWO_HANDED.has(state.expected),
    }
    return this.progress
  }

  stop() { this.stopped = true }
}

export const bisindoSignService = {
  async start(target: string, _kind: SignKind): Promise<SignSession> {
    if (!/^[A-Z]+$/.test(target.toUpperCase().replace(/[^A-Z0-9]/g, ''))) throw { error: 'unsupported_sign' }
    const [model, find] = await Promise.all([loadBisindoModel(), createHandFinder(2).catch(() => null)])
    return new BisindoSession(target, model, find)
  },
}
