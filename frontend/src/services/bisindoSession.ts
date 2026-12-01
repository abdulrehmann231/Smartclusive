import type { SignKind } from '../api/types'
import type { SignProgress, SignSession } from './signService'
import { createHandFinder, type HandFrame } from './hands'
import { bisindoFrameContext, classifyBisindo, loadBisindoModel } from './bisindo'

const STABLE_FRAMES = 3
const HOLD_MS = 250
const MAX_GAP_MS = 1000
const RELEASE_MS = 300
// Right after a letter is accepted the hands are still in the old pose.
const SWITCH_GRACE_MS = 2000

/** Target-blind hold logic: the expected letter never changes the model's ranking. */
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

class BisindoSession implements SignSession {
  private stopped = false
  private progress: SignProgress
  private readonly verifier: SignVerifier
  private readonly ctx = bisindoFrameContext()
  // Landmarks are drawn as guidance only; the image model does the grading.
  private find: ((image: HTMLImageElement) => HandFrame) | null = null

  constructor(target: string, private readonly model: Awaited<ReturnType<typeof loadBisindoModel>>) {
    this.verifier = new SignVerifier(target)
    this.progress = this.verifier.state()
    createHandFinder(2).then(find => { this.find = find }).catch(() => {})
  }

  state() { return this.progress }

  async sendFrame(dataUrl: string): Promise<SignProgress> {
    if (this.stopped) return this.progress
    const image = new Image()
    image.src = dataUrl
    await image.decode()
    const { letter, candidates, luma } = await classifyBisindo(this.model, image, this.ctx,
      { width: image.naturalWidth, height: image.naturalHeight })
    if (!this.stopped) this.progress = { ...this.verifier.update(letter, performance.now()), candidates, luma,
        hands: this.find?.(image).hands, frameWidth: image.naturalWidth, frameHeight: image.naturalHeight }
    return this.progress
  }

  stop() { this.stopped = true }
}

export const bisindoSignService = {
  async start(target: string, _kind: SignKind): Promise<SignSession> {
    if (!/^[A-Z]+$/.test(target.toUpperCase().replace(/[^A-Z0-9]/g, ''))) throw { error: 'unsupported_sign' }
    return new BisindoSession(target, await loadBisindoModel())
  },
}
