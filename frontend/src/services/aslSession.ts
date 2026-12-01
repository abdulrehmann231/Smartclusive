import type { SignKind } from '../api/types'
import type { SignProgress, SignSession } from './signService'
import { SignVerifier } from './bisindoSession'
import { createHandFinder, type HandFrame } from './hands'
import { createSVC, extractFeatures, thumbSideOffset } from './aslCore'

const CONF_MIN = 0.55
const MARGIN_MIN = 0.15
const SMOOTH_FRAMES = 5
const MOTION = new Set(['J', 'Z'])
const THUMB_RULES = [
  { lo: 'A', loMax: -0.1, hi: 'S', hiMin: 0.35 },
  { lo: 'T', loMax: 0.3, hi: 'N', hiMin: 0.38 },
  { lo: 'N', loMax: 0.62, hi: 'M', hiMin: 0.7 },
]

type Svc = { classes: string[]; predictProba(f: number[]): Float64Array }
let loaded: Promise<Svc> | undefined

function loadSvc() {
  loaded ??= (async () => {
    const res = await fetch(`${import.meta.env.BASE_URL}models/asl/svc.json`)
    if (!res.ok) throw new Error('ASL model unavailable')
    return createSVC(await res.json()) as Svc
  })().catch(error => { loaded = undefined; throw error })
  return loaded
}

class AslSession implements SignSession {
  private stopped = false
  private history: number[][] = []
  private progress: SignProgress
  private readonly verifier: SignVerifier
  private readonly indices: number[]

  constructor(target: string, kind: SignKind, private readonly svc: Svc, private readonly find: (image: HTMLImageElement) => HandFrame) {
    this.verifier = new SignVerifier(target)
    this.progress = this.verifier.state()
    const allowed = kind === 'number' ? /[0-9]/ : /[A-Z]/
    this.indices = svc.classes.map((c, i) => (allowed.test(c) ? i : -1)).filter(i => i >= 0)
  }

  state() { return this.progress }

  private rank(pts: number[][], handed: string) {
    // J and Z need motion, so a still frame only competes for them when they are the target.
    const motionOk = MOTION.has(this.progress.expected ?? '')
    let best: { vec: number[]; max: number } | null = null
    for (const h of [handed, handed === 'Left' ? 'Right' : 'Left']) {
      const p = this.svc.predictProba(extractFeatures(pts, h))
      const raw = this.indices.map(i => (motionOk || !MOTION.has(this.svc.classes[i]) ? p[i] : 0))
      const total = raw.reduce((a, b) => a + b, 0) || 1
      const vec = raw.map(v => v / total)
      const max = Math.max(...vec)
      if (!best || max > best.max) best = { vec, max }
    }
    this.history.push(best!.vec)
    if (this.history.length > SMOOTH_FRAMES) this.history.shift()
    let ranked = this.indices.map((i, j) => ({
      label: this.svc.classes[i], score: this.history.reduce((s, row) => s + row[j], 0) / this.history.length,
    })).sort((a, b) => b.score - a.score)
    const [first, second] = ranked
    if (first.score - second.score < MARGIN_MIN) {
      const pair = new Set([first.label, second.label])
      const rule = THUMB_RULES.find(r => pair.has(r.lo) && pair.has(r.hi))
      const offset = thumbSideOffset(pts)
      const win = rule && (offset <= rule.loMax ? rule.lo : offset >= rule.hiMin ? rule.hi : null)
      if (rule && win) {
        ranked = [{ label: win, score: first.score + second.score },
          { label: win === rule.lo ? rule.hi : rule.lo, score: 0 }, ...ranked.slice(2)]
      }
    }
    return ranked
  }

  async sendFrame(dataUrl: string): Promise<SignProgress> {
    if (this.stopped) return this.progress
    const image = new Image()
    image.src = dataUrl
    await image.decode()
    if (this.stopped) return this.progress
    const { hands, handed, luma } = this.find(image)
    const hand = hands[0]
    const frame = { hands, frameWidth: image.naturalWidth, frameHeight: image.naturalHeight, luma }
    const now = performance.now()
    if (!hand) {
      this.history = []
      const state = this.verifier.update(null, now)
      this.progress = { ...state, feedback: state.feedback === 'uncertain' ? 'no_hand' : state.feedback, candidates: [], ...frame }
      return this.progress
    }
    const ranked = this.rank(hand.map(p => [p.x, p.y, p.z]), handed[0] ?? 'Right')
    const ok = ranked[0].score >= CONF_MIN && ranked[0].score - ranked[1].score >= MARGIN_MIN
    this.progress = { ...this.verifier.update(ok ? ranked[0].label : null, now), candidates: ranked.slice(0, 3), ...frame }
    return this.progress
  }

  stop() { this.stopped = true }
}

export const aslSignService = {
  async start(target: string, kind: SignKind): Promise<SignSession> {
    const [svc, find] = await Promise.all([loadSvc(), createHandFinder(1)])
    return new AslSession(target, kind, svc, find)
  },
}
