import { useEffect, useRef, useState } from 'react'

// "Signy", the Smart Clusive mascot, as short transparent animations (public/maskot/).
// Decorative only: screen readers skip it.

export type MascotAnimation = 'wave' | 'sign' | 'celebrate'
/** Still expressions. The ekspresi/ pictures are optional: a missing one falls back to the plain mascot. */
export type MascotStill =
  | MascotAnimation
  | 'senang' | 'bangga' | 'isyarat' | 'melambai' | 'bingung' | 'kaget' | 'sedih' | 'mengantuk'

interface Props {
  animation?: MascotAnimation
  /** Show this still picture instead of an animation. */
  still?: MascotStill
  /** Height of the box in px. */
  size?: number
  loop?: boolean
  /** Called when an animation that does not loop has finished. */
  onEnded?: () => void
  className?: string
}

const BASE = '/maskot/'
const VIDEO: Record<MascotAnimation, string> = {
  wave: 'signy-melambai-transparan.webm',
  sign: 'signy-isyarat-transparan.webm',
  celebrate: 'signy-lompat-transparan.webm',
}
const POSTER: Record<MascotAnimation, string> = {
  wave: 'signy-melambai.png',
  sign: 'signy-isyarat.png',
  celebrate: 'signy-lompat.png',
}
const EXPRESSION = ['senang', 'bangga', 'isyarat', 'melambai', 'bingung', 'kaget', 'sedih', 'mengantuk']
const FALLBACK = 'signy.png'
// The animation frames are 744 x 876.
const RATIO = 744 / 876

function stillSrc(still: MascotStill) {
  if (still in POSTER) return BASE + POSTER[still as MascotAnimation]
  return `${BASE}ekspresi/${EXPRESSION.indexOf(still) + 1}-${still}.png`
}

/** Safari and iOS cannot play VP9 WebM with transparency: they get the still picture. */
function canPlayAlphaWebm() {
  if (typeof document === 'undefined') return false
  const ua = navigator.userAgent
  const safari = /^((?!chrome|chromium|crios|fxios|android|edg).)*safari/i.test(ua) || /iP(hone|ad|od)/.test(ua)
  if (safari) return false
  return document.createElement('video').canPlayType('video/webm; codecs="vp9"') !== ''
}

function useReducedMotion() {
  const query = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
  const [reduced, setReduced] = useState(query?.matches ?? false)
  useEffect(() => {
    if (!query) return
    const update = () => setReduced(query.matches)
    query.addEventListener?.('change', update)
    return () => query.removeEventListener?.('change', update)
  }, [query])
  return reduced
}

/** True once the box has come near the screen, so off-screen videos are never downloaded. */
function useNearScreen(ref: React.RefObject<HTMLElement>) {
  const [near, setNear] = useState(typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    if (near || !ref.current) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setNear(true)
        observer.disconnect()
      }
    }, { rootMargin: '200px' })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [near, ref])
  return near
}

export function Mascot({ animation = 'wave', still, size = 240, loop = true, onEnded, className = '' }: Props) {
  const box = useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  const near = useNearScreen(box)
  const [playable] = useState(canPlayAlphaWebm)
  const [missing, setMissing] = useState(false)
  const endedRef = useRef(onEnded)
  endedRef.current = onEnded

  useEffect(() => setMissing(false), [still, animation])

  const showVideo = !still && !reduced && playable && near
  const picture = missing ? BASE + FALLBACK : stillSrc(still ?? animation)

  // A one-time animation shown as a still picture still ends, so the caller's flow goes on.
  useEffect(() => {
    if (showVideo || loop || still || !endedRef.current) return
    const timer = window.setTimeout(() => endedRef.current?.(), 2000)
    return () => window.clearTimeout(timer)
  }, [showVideo, loop, still, animation])

  return (
    <span ref={box} className={`signy ${className}`} aria-hidden="true"
      style={{ width: Math.round(size * RATIO), height: size }}>
      {showVideo ? (
        <video key={animation} src={BASE + VIDEO[animation]} poster={BASE + POSTER[animation]}
          autoPlay muted playsInline loop={loop} preload="auto" disablePictureInPicture
          onEnded={() => endedRef.current?.()} />
      ) : (
        <img src={picture} alt="" draggable={false} onError={() => setMissing(true)} />
      )}
    </span>
  )
}
