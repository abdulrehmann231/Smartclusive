// MediaPipe (Apache-2.0) is served from this site, so no third-party host is contacted.
const DIST = {
  simd: {
    wasmLoaderPath: new URL('../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js', import.meta.url).href,
    wasmBinaryPath: new URL('../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm', import.meta.url).href,
  },
  basic: {
    wasmLoaderPath: new URL('../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_nosimd_internal.js', import.meta.url).href,
    wasmBinaryPath: new URL('../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_nosimd_internal.wasm', import.meta.url).href,
  },
}
const HAND_MODEL = `${import.meta.env.BASE_URL}models/hands/hand_landmarker.task`
const DARK_LUMA = 70
// Landmarkers are shared between sessions and need strictly increasing timestamps.
let lastTime = 0

export type Point = { x: number; y: number; z: number }
export interface HandFrame { hands: Point[][]; handed: string[]; luma: number }
type Result = { landmarks?: Point[][]; handedness?: { categoryName: string }[][]; handednesses?: { categoryName: string }[][] }
type Landmarker = { detectForVideo(image: CanvasImageSource, timestamp: number): Result }

const cache = new Map<number, Promise<Landmarker>>()

function load(numHands: number) {
  let found = cache.get(numHands)
  if (!found) {
    found = (async () => {
      const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision')
      const files = (await FilesetResolver.isSimdSupported()) ? DIST.simd : DIST.basic
      const options = (delegate: 'GPU' | 'CPU') => ({
        baseOptions: { modelAssetPath: HAND_MODEL, delegate }, runningMode: 'VIDEO' as const, numHands,
        // Touching hands score low, so two-hand tracking is more permissive.
        minHandDetectionConfidence: numHands > 1 ? 0.3 : 0.4, minHandPresenceConfidence: numHands > 1 ? 0.3 : 0.4, minTrackingConfidence: numHands > 1 ? 0.3 : 0.4,
      })
      return HandLandmarker.createFromOptions(files, options('GPU'))
        .catch(() => HandLandmarker.createFromOptions(files, options('CPU'))) as Promise<Landmarker>
    })().catch(error => { cache.delete(numHands); throw error })
    cache.set(numHands, found)
  }
  return found
}

/** Finds hand landmarks. Dim frames are brightened only when the original shows no hand. Coordinates are unmirrored, 0..1. */
export async function createHandFinder(numHands: number) {
  const landmarker = await load(numHands)
  const work = document.createElement('canvas')
  const probe = document.createElement('canvas')
  probe.width = 32
  probe.height = 24
  return (image: HTMLImageElement): HandFrame => {
    const pctx = probe.getContext('2d', { willReadFrequently: true })!
    pctx.drawImage(image, 0, 0, 32, 24)
    const d = pctx.getImageData(0, 0, 32, 24).data
    let luma = 0
    for (let i = 0; i < d.length; i += 4) luma += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
    luma /= d.length / 4
    work.width = image.naturalWidth
    work.height = image.naturalHeight
    const ctx = work.getContext('2d')!
    const detect = (gain: number) => {
      ctx.filter = gain > 1 ? `brightness(${gain.toFixed(2)}) contrast(1.1)` : 'none'
      ctx.drawImage(image, 0, 0)
      lastTime = Math.max(performance.now(), lastTime + 1)
      return landmarker.detectForVideo(work, lastTime)
    }
    // A lit hand on a dark background is already well exposed; brightening it washes it out.
    let result = detect(1)
    if (!result.landmarks?.length && luma < DARK_LUMA) result = detect(Math.min(2.6, 110 / Math.max(luma, 8)))
    const sides = result.handedness ?? result.handednesses ?? []
    return { hands: result.landmarks ?? [], handed: sides.map(s => s[0]?.categoryName ?? 'Right'), luma }
  }
}
