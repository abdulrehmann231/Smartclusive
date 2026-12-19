import { env, InferenceSession, Tensor } from 'onnxruntime-web/wasm'
import metadata from './bisindo-model.json'

const wasm = new URL('../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm', import.meta.url).href
export const letters = metadata.labels
// Production builds do not include this loader unless it is referenced explicitly.
const mjs = new URL('../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs', import.meta.url).href
let session: Promise<InferenceSession> | undefined

export function loadBisindoModel() {
  if (!session) {
    env.wasm.numThreads = 1
    env.wasm.wasmPaths = { wasm, mjs }
    session = InferenceSession.create(
      `${import.meta.env.BASE_URL}models/bisindo/mobilenetv3_bisindo.onnx`,
      { executionProviders: ['wasm'] },
    ).catch(error => { session = undefined; throw error })
  }
  return session
}

type Region = { x: number; y: number; width: number; height: number }

/** Class probabilities for one region of the frame. */
export async function bisindoProbabilities(model: InferenceSession, source: CanvasImageSource, ctx: CanvasRenderingContext2D, region?: Region, fill?: string) {
  const { size, mean, std } = metadata
  const plane = size * size
  if (fill) {
    // Parts of a hand region outside the frame take the frame's own color.
    ctx.fillStyle = fill
    ctx.fillRect(0, 0, size, size)
  }
  if (region) ctx.drawImage(source, region.x, region.y, region.width, region.height, 0, 0, size, size)
  else ctx.drawImage(source, 0, 0, size, size)
  const { data } = ctx.getImageData(0, 0, size, size)
  const input = new Float32Array(3 * plane)
  for (let c = 0; c < 3; c++) {
    for (let i = 0; i < plane; i++) {
      input[c * plane + i] = (data[4 * i + c] / 255 - mean[c]) / std[c]
    }
  }
  const { logits } = await model.run({ image: new Tensor('float32', input, [1, 3, size, size]) })
  const values = Array.from(logits.data as Float32Array)
  const best = Math.max(...values)
  const exp = values.map(v => Math.exp(v - best))
  const total = exp.reduce((x, y) => x + y, 0)
  return exp.map(v => v / total)
}

export function rankBisindo(probabilities: number[], threshold = metadata.threshold, margin = metadata.margin) {
  const ranked = probabilities.map((_, i) => i).sort((x, y) => probabilities[y] - probabilities[x])
  const [best, next] = ranked
  const score = probabilities[best]
  return {
    candidates: ranked.slice(0, 3).map(i => ({ label: letters[i], score: probabilities[i] })),
    letter: score >= threshold && score - probabilities[next] >= margin ? letters[best] : null,
    score,
  }
}

// BISINDO is learned by beginners: a pose close to the letter is good enough.
// While a word is spelled, the letter the learner is asked for counts when the model
// still sees it among its top guesses, even if another letter scores a little higher.
export const NEAR_MIN = 0.18
export const NEAR_TOP = 3
export const NEAR_MAX_OTHER = 0.7

/** The expected letter when the pose is close to it, else the strict pick. */
export function lenientLetter(probabilities: number[], strict: string | null, expected: string | null) {
  if (!expected || strict === expected) return strict
  const i = letters.indexOf(expected)
  if (i < 0) return strict
  const p = probabilities[i]
  const best = Math.max(...probabilities)
  const rank = probabilities.filter((q) => q > p).length
  // Never when another letter is clearly certain: that is a different sign, not a sloppy one.
  return p >= NEAR_MIN && rank < NEAR_TOP && best < NEAR_MAX_OTHER ? expected : strict
}

export async function classifyBisindo(model: InferenceSession, source: CanvasImageSource, ctx: CanvasRenderingContext2D) {
  return rankBisindo(await bisindoProbabilities(model, source, ctx))
}

export function bisindoFrameContext() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = metadata.size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas is unavailable')
  ctx.imageSmoothingQuality = 'high'
  return ctx
}
