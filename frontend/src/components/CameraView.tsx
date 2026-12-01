import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../store/i18n'
import { DEMO_MODE } from '../config'
import { boxCrop } from '../services/boxCrop'

// Signing frames are classified on this device.
const SIGN_FRAME_MAX_SIDE = 640
const SIGN_FRAME_JPEG_QUALITY = 0.9

const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]]

type Perm = 'idle' | 'requesting' | 'granted' | 'denied' | 'unavailable'

interface Box {
  x: number
  y: number
  w: number
  h: number
}

interface Props {
  active?: boolean
  box?: Box | null
  boxLabel?: string
  // Called with a data-URL snapshot when captureSignal changes (Feature 2).
  onCapture?: (dataUrl: string) => void
  captureSignal?: number
  signing?: boolean
  onCaptureError?: () => void
  overlay?: React.ReactNode
  facing?: 'user' | 'environment'
  canFlip?: boolean
  square?: boolean
  // Keep only the centered square guide, as a fraction of the shorter side.
  cropBox?: number
  hands?: { x: number; y: number }[][]
  handsFrame?: [number, number]
  handsOk?: boolean
  onReadyChange?: (ready: boolean) => void
  onLuma?: (luma: number) => void
}

// Live camera with explicit permission gating + graceful fallbacks
// (fingerspelling-recognition spec: no capture until consent).
export function CameraView({ active = true, box, boxLabel, onCapture, captureSignal, overlay, signing = false, onCaptureError, facing: initialFacing = 'user', canFlip = false, square = false, cropBox, onReadyChange, onLuma, hands, handsFrame = [4, 3], handsOk = false }: Props) {
  const { t } = useI18n()
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const cameraRequestRef = useRef(0)
  const streamRef = useRef<MediaStream | null>(null)
  const [perm, setPerm] = useState<Perm>('idle')
  const [facing, setFacing] = useState(initialFacing)
  const [live, setLive] = useState(false)
  // CSS only: captured frames stay unmirrored, as the model expects.
  const [mirrored, setMirrored] = useState(initialFacing === 'user')
  const readyRef = useRef(onReadyChange)
  readyRef.current = onReadyChange
  useEffect(() => { readyRef.current?.(live && perm === 'granted') }, [live, perm])

  async function requestCamera(nextFacing: 'user' | 'environment' = facing) {
    if (!navigator.mediaDevices?.getUserMedia) {
      setPerm('unavailable')
      return
    }
    setPerm('requesting')
    setLive(false)
    const requestId = ++cameraRequestRef.current
    // Phones often cannot open a second camera while the first is held.
    streamRef.current?.getTracks().forEach((track) => track.stop())
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: cropBox ? { facingMode: nextFacing, width: { ideal: 1280 }, height: { ideal: 720 } } : { facingMode: nextFacing }, audio: false })
      if (requestId !== cameraRequestRef.current) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = stream
      stream.getVideoTracks?.()[0]?.addEventListener?.('ended', () => {
        if (streamRef.current !== stream) return
        setLive(false)
        setPerm('unavailable')
      })
      // Use the camera we actually got: laptops ignore a rear-camera request.
      const actual = stream.getVideoTracks?.()[0]?.getSettings?.().facingMode
      setFacing(nextFacing)
      setMirrored(actual ? actual === 'user' : nextFacing === 'user')
      // Render the <video> first, then bind the stream in the effect below.
      setPerm('granted')
    } catch (err: unknown) {
      if (requestId !== cameraRequestRef.current) return
      const name = (err as { name?: string })?.name
      setPerm(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'unavailable')
    }
  }

  // Average brightness of the live preview, so the page can warn before a photo is taken.
  const lumaRef = useRef(onLuma)
  lumaRef.current = onLuma
  const wantsLuma = !!onLuma
  useEffect(() => {
    if (!wantsLuma || !live || perm !== 'granted') return
    const probe = document.createElement('canvas')
    probe.width = 32
    probe.height = 24
    const ctx = probe.getContext('2d', { willReadFrequently: true })
    const timer = window.setInterval(() => {
      const v = videoRef.current
      if (!ctx || !v?.videoWidth) return
      ctx.drawImage(v, 0, 0, 32, 24)
      const d = ctx.getImageData(0, 0, 32, 24).data
      let sum = 0
      for (let i = 0; i < d.length; i += 4) sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
      lumaRef.current?.(sum / (d.length / 4))
    }, 700)
    return () => window.clearInterval(timer)
  }, [wantsLuma, live, perm])

  function flip() {
    void requestCamera(facing === 'user' ? 'environment' : 'user')
  }

  // Attach the stream once the <video> element is actually in the DOM.
  useEffect(() => {
    if (perm === 'granted' && videoRef.current && streamRef.current) {
      const v = videoRef.current
      v.srcObject = streamRef.current
      v.play().catch(() => {})
    }
  }, [perm])

  useEffect(() => {
    if (active) requestCamera()
    return () => {
      cameraRequestRef.current += 1
      streamRef.current?.getTracks().forEach((tr) => tr.stop())
      streamRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])

  // Snapshot when Feature 2 asks for a capture. A request made before this camera
  // was mounted is stale and must not take a photo.
  const handledSignal = useRef(captureSignal)
  useEffect(() => {
    if (captureSignal === handledSignal.current) return
    handledSignal.current = captureSignal
    if (!captureSignal || !onCapture) return
    const v = videoRef.current
    if (signing && (!v?.videoWidth || perm !== 'granted' || v.readyState < 2)) {
      onCaptureError?.()
      return
    }
    const canvas = canvasRef.current ?? (canvasRef.current = document.createElement('canvas'))
    const sourceW = v?.videoWidth || 640
    const sourceH = v?.videoHeight || 480
    const scale = signing ? Math.min(1, SIGN_FRAME_MAX_SIDE / Math.max(sourceW, sourceH)) : 1
    const crop = cropBox && v?.clientWidth && v.clientHeight
      ? boxCrop(sourceW, sourceH, v.clientWidth, v.clientHeight, cropBox) : null
    const w = Math.round(crop ? crop.side : sourceW * scale)
    const h = Math.round(crop ? crop.side : sourceH * scale)
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (signing && !ctx) {
      onCaptureError?.()
      return
    }
    if (v && ctx && perm === 'granted' && v.videoWidth) {
      if (crop) ctx.drawImage(v, crop.x, crop.y, crop.side, crop.side, 0, 0, w, h)
      else ctx.drawImage(v, 0, 0, w, h)
      onCapture(canvas.toDataURL('image/jpeg', signing ? SIGN_FRAME_JPEG_QUALITY : 0.9))
    } else if (!DEMO_MODE) {
      onCaptureError?.()
    } else {
      // Demo only: placeholder snapshot so the mock flow works without a real camera.
      if (ctx) {
        ctx.fillStyle = '#170f22'
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = '#8b5cf6'
        ctx.font = 'bold 40px Segoe UI, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('📷 ' + t('cam.sampleObject'), w / 2, h / 2)
      }
      onCapture(canvas.toDataURL('image/png'))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [captureSignal])

  const showVideo = perm === 'granted'
  const showAsk = perm === 'idle' || perm === 'requesting'
  const showFallback = perm === 'denied' || perm === 'unavailable'

  return (
    <div className={'camera' + (square ? ' camera--square' : '')}>
      {/* Keep the element mounted while granted so the ref exists for binding. */}
      {/* The wrapper takes the size and the mirroring: Safari mis-sizes a video that is itself
          absolutely positioned, transformed and centered by the grid. */}
      {showVideo && (
        <div className={'camera__media' + (mirrored ? ' is-mirrored' : '')}>
          <video ref={videoRef} playsInline muted autoPlay onLoadedData={() => setLive(true)} />
        </div>
      )}
      {showVideo && !!hands?.length && (
        // "slice" crops exactly like the video's object-fit: cover.
        <svg className={'camera__hands' + (mirrored ? ' is-mirrored' : '') + (handsOk ? ' is-ok' : '')} aria-hidden="true"
          viewBox={`0 0 ${handsFrame[0]} ${handsFrame[1]}`} preserveAspectRatio="xMidYMid slice">
          {hands.map((pts, h) => (
            <g key={h} strokeWidth={handsFrame[0] / 200}>
              {BONES.map(([a, b]) => pts[a] && pts[b] && (
                <line key={`${a}-${b}`} x1={pts[a].x * handsFrame[0]} y1={pts[a].y * handsFrame[1]}
                  x2={pts[b].x * handsFrame[0]} y2={pts[b].y * handsFrame[1]} />
              ))}
              {pts.map((p, i) => <circle key={i} cx={p.x * handsFrame[0]} cy={p.y * handsFrame[1]} r={handsFrame[0] / 130} />)}
            </g>
          ))}
        </svg>
      )}
      {showVideo && canFlip && (
        <button type="button" className="camera__flip" onClick={flip} aria-label={t('cam.flip')} title={t('cam.flip')}>🔄</button>
      )}

      {showAsk && (
        <div className="camera__denied">
          <div style={{ fontSize: 40 }}>📷</div>
          <p>{t('cam.needs')}</p>
          <button className="btn btn--accent" onClick={() => requestCamera()} disabled={perm === 'requesting'}>
            {perm === 'requesting' ? t('cam.requesting') : t('cam.allow')}
          </button>
        </div>
      )}

      {showFallback && (
        <div className="camera__denied">
          <div style={{ fontSize: 40 }}>{perm === 'denied' ? '🚫' : '📷'}</div>
          <p>{perm === 'denied' ? t('cam.denied') : t('cam.unavailable')}</p>
          <p className="camera__hint">{t(signing ? 'cam.hint' : 'cam.hintPhoto')}</p>
          <button
            className="btn btn--ghost"
            style={{ color: '#fff', borderColor: 'rgba(255,255,255,.5)' }}
            onClick={() => requestCamera()}
          >
            {t('common.retry')}
          </button>
        </div>
      )}

      {box && showVideo && (
        <div
          className="camera__box"
          style={{
            left: `${box.x * 100}%`,
            top: `${box.y * 100}%`,
            width: `${box.w * 100}%`,
            height: `${box.h * 100}%`,
          }}
        >
          {boxLabel && <span className="camera__box-label">{boxLabel}</span>}
        </div>
      )}

      {overlay}
    </div>
  )
}
