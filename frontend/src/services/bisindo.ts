import { env, InferenceSession, Tensor } from 'onnxruntime-web/wasm'
import metadata from './bisindo-model.json'

const wasm = new URL('../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm', import.meta.url).href
export const letters = metadata.labels
let session: Promise<InferenceSession> | undefined

export function loadBisindoModel() {
  if (!session) {
    env.wasm.numThreads = 1
    env.wasm.wasmPaths = { wasm }
    session = InferenceSession.create(
      `${import.meta.env.BASE_URL}models/bisindo/mobilenetv3_bisindo.onnx`,
      { executionProviders: ['wasm'] },
    ).catch(error => { session = undefined; throw error })
  }
  return session
}

export async function classifyBisindo(model: InferenceSession, video: HTMLVideoElement, ctx: CanvasRenderingContext2D) {
  const { size, mean, std, threshold, margin } = metadata
  const plane = size * size
  ctx.drawImage(video, 0, 0, size, size)
  const { data } = ctx.getImageData(0, 0, size, size)
  const input = new Float32Array(3 * plane)
  for (let c = 0; c < 3; c++) {
    for (let i = 0; i < plane; i++) {
      input[c * plane + i] = (data[4 * i + c] / 255 - mean[c]) / std[c]
    }
  }
  const tensor = new Tensor('float32', input, [1, 3, size, size])
  const { logits } = await model.run({ image: tensor })
  const values = Array.from(logits.data as Float32Array)
  const ranked = values.map((_, i) => i).sort((a, b) => values[b] - values[a])
  const [best, next] = ranked
  const total = values.reduce((sum, value) => sum + Math.exp(value - values[best]), 0)
  const score = 1 / total
  const gap = score - Math.exp(values[next] - values[best]) / total
  return { letter: score >= threshold && gap >= margin ? letters[best] : null, score }
}

export function bisindoFrameContext() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = metadata.size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas is unavailable')
  ctx.imageSmoothingQuality = 'high'
  return ctx
}
