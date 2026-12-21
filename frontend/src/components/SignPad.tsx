import { useEffect, useMemo, useRef, useState } from 'react'
import type { SignKind } from '../api/types'
import { signService, type SignProgress, type SignSession } from '../services/signService'
import { CameraView } from './CameraView'
import { Mascot } from './Mascot'
import { useI18n } from '../store/i18n'
import { useSignLang } from '../store/signLang'
import { spellable } from '../data/vocabulary'

interface Props {
  target: string
  kind: SignKind
  onComplete: () => void
  onCancel?: () => void
  /** Told about every recognition step, so a letter guide next to the camera can follow along. */
  onProgress?: (progress: SignProgress) => void
}

const FRAME_INTERVAL_MS = 60
// Signy celebrates a correct sign for this long before the page moves on.
const CELEBRATE_MS = 1500
// A wrong sign shows a confused Signy briefly, at most once every few seconds.
const CONFUSED_MS = 1000
const CONFUSED_GAP_MS = 3000

export function SignPad({ target: rawTarget, kind, onComplete, onCancel, onProgress }: Props) {
  const { t } = useI18n()
  const lang = useSignLang()
  // Only letters and digits are signed: "café" -> CAFE, "Good morning" -> GOODMORNING.
  const target = useMemo(() => spellable(rawTarget), [rawTarget])
  const units = useMemo(() => target.split(''), [target])
  const [progress, setProgress] = useState<SignProgress>({
    matched: [],
    expected: units[0] ?? null,
    complete: units.length === 0,
    target: target.toUpperCase(),
  })
  const [capturing, setCapturing] = useState(false)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [captureSignal, setCaptureSignal] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const [reaction, setReaction] = useState<'celebrate' | 'confused' | null>(null)
  const reactionTimer = useRef<number | null>(null)
  const confusedAt = useRef(-Infinity)
  const lastFeedback = useRef<SignProgress['feedback']>(undefined)

  function react(kind: 'celebrate' | 'confused', ms: number) {
    if (reactionTimer.current !== null) window.clearTimeout(reactionTimer.current)
    setReaction(kind)
    reactionTimer.current = window.setTimeout(() => { reactionTimer.current = null; setReaction(null) }, ms)
  }
  useEffect(() => () => { if (reactionTimer.current !== null) window.clearTimeout(reactionTimer.current) }, [])

  const sessionRef = useRef<SignSession | null>(null)
  const timerRef = useRef<number | null>(null)
  const capturingRef = useRef(false)
  const busyRef = useRef(false)
  const generationRef = useRef(0)
  const completeRef = useRef(onComplete)
  completeRef.current = onComplete
  const progressRef = useRef(onProgress)
  progressRef.current = onProgress
  useEffect(() => { progressRef.current?.(progress) }, [progress])

  function stopCapturing() {
    capturingRef.current = false
    setCapturing(false)
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    timerRef.current = null
  }

  useEffect(() => {
    let alive = true
    generationRef.current += 1
    busyRef.current = false
    stopCapturing()
    sessionRef.current = null
    setReady(false)
    setError('')
    setProgress({ matched: [], expected: units[0] ?? null, complete: false, target })
    signService.start(target, kind, lang).then((session) => {
      if (!alive) { session.stop(); return }
      sessionRef.current = session
      setProgress(session.state())
      setReady(true)
    }).catch(() => { if (alive) setError(t('sp.errModel', { lang: lang.toUpperCase() })) })
    return () => {
      alive = false
      generationRef.current += 1
      capturingRef.current = false
      sessionRef.current?.stop()
      sessionRef.current = null
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
    // A language change must not reset a signing session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, kind, attempt, lang])

  function scheduleCapture() {
    if (!capturingRef.current) return
    timerRef.current = window.setTimeout(() => {
      if (capturingRef.current) setCaptureSignal((n) => n + 1)
    }, FRAME_INTERVAL_MS)
  }

  async function handleCapture(dataUrl: string) {
    const session = sessionRef.current
    if (!session || !capturingRef.current || busyRef.current) return
    const generation = generationRef.current
    busyRef.current = true
    try {
      const next = await session.sendFrame(dataUrl)
      if (generation !== generationRef.current) return
      setProgress(next)
      const previousFeedback = lastFeedback.current
      lastFeedback.current = next.feedback
      if (next.complete) {
        stopCapturing()
        react('celebrate', CELEBRATE_MS)
        timerRef.current = window.setTimeout(() => completeRef.current(), CELEBRATE_MS)
      } else if (next.feedback === 'different_sign' && previousFeedback !== 'different_sign'
        && performance.now() - confusedAt.current > CONFUSED_GAP_MS) {
        confusedAt.current = performance.now()
        react('confused', CONFUSED_MS)
      } else if (next.feedback === 'model_unavailable') {
        stopCapturing()
        setError(t('sp.modelUnavailable'))
      }
    } catch {
      if (generation === generationRef.current) {
        stopCapturing()
        setError(t('sp.errGeneric'))
      }
    } finally {
      if (generation === generationRef.current) {
        busyRef.current = false
        scheduleCapture()
      }
    }
  }

  function startCapturing() {
    if (capturingRef.current || busyRef.current || !ready || progress.complete) return
    setError('')
    capturingRef.current = true
    setCapturing(true)
    setCaptureSignal((n) => n + 1)
  }

  function captureUnavailable() {
    stopCapturing()
    setError(t('cam.hint'))
  }

  const multiDigit = kind === 'number' && units.length > 1
  const noun = t(kind === 'letter' ? 'sp.letter' : kind === 'number' ? 'sp.number' : 'sp.word')
  const Noun = noun.charAt(0).toUpperCase() + noun.slice(1)

  return (
    <div className={'signpad' + (capturing ? ' is-capturing' : '')}>
      <CameraView active signing onCapture={handleCapture} onCaptureError={captureUnavailable} captureSignal={captureSignal}
        hands={capturing ? progress.hands : undefined} handsFrame={[progress.frameWidth ?? 4, progress.frameHeight ?? 3]}
        handsOk={progress.feedback === 'hold' || progress.feedback === 'accepted'}
        overlay={<>
          {reaction && (
            <div className={'signpad__mascot signpad__mascot--' + reaction}>
              {reaction === 'celebrate'
                ? <Mascot animation="celebrate" loop={false} size={200} />
                : <Mascot still="bingung" size={140} />}
            </div>
          )}
          {capturing && (
          <>
            <div className="camera__msg" aria-hidden="true">
              {progress.needsSecondHand ? t('sp.secondHand', { x: progress.expected ?? '' })
                : progress.feedback ? t(`sp.feedback.${progress.feedback}`, { x: progress.candidates?.[0]?.label ?? '' }) : ''}
            </div>
            <div className="camera__guide"><span>{t(lang === 'asl' ? 'sp.guideOne' : 'sp.guide')}</span></div>
            {progress.expected && <div className="camera__letter">{progress.expected}</div>}
          </>
          )}
        </>} />

      <div className="signpad__target">
        {units.map((u, i) => {
          const matched = i < progress.matched.length
          const expected = i === progress.matched.length && !progress.complete
          return (
            <span key={i} className={'signpad__slot' + (matched ? ' matched' : '') + (expected ? ' expected' : '')}>
              {u}
            </span>
          )
        })}
      </div>

      {capturing && progress.feedback && (
        <p role="status" className="signpad__status" style={{ marginTop: 12 }}>
          {t(`sp.feedback.${progress.feedback}`, {
            x: progress.candidates?.[0]?.label ?? '',
          })}
        </p>
      )}

      {capturing && progress.needsSecondHand && (
        <div className="alert signpad__dark signpad__second">🤲 {t('sp.secondHand', { x: progress.expected ?? '' })}</div>
      )}
      {capturing && !!progress.candidates?.length && (
        <div className="signpad__top3">
          {progress.candidates.map((c) => <span key={c.label}><b>{c.label}</b> {Math.round(c.score * 100)}%</span>)}
        </div>
      )}
      {capturing && progress.luma !== undefined && progress.luma < 70 && !progress.hands?.length && (
        <div className="alert signpad__dark">💡 {t('sp.dark')}</div>
      )}

      {multiDigit && <div className="card__sub">{t('sp.multiDigit')}</div>}

      {error && (
        <div className="alert alert--error" style={{ marginTop: 12 }}>
          <span>{error}</span>
          <button className="btn btn--ghost" onClick={() => setAttempt((n) => n + 1)}>
            {t('common.retry')}
          </button>
        </div>
      )}

      {progress.complete ? (
        <div className="alert alert--success" style={{ marginTop: 12 }}>
          ✅ {t('sp.success', { Kind: Noun })}
        </div>
      ) : (
        <>
          <div className="alert alert--info" style={{ marginTop: 12 }}>
            {capturing
              ? t('sp.signThe', { kind: noun, x: progress.expected ?? '' })
              : t('sp.startPrompt', { kind: noun })}
          </div>
          <div className="row mt signpad__actions">
            {!capturing ? (
              <button className="btn btn--primary" onClick={startCapturing} disabled={!ready}>
                {t('sp.startBtn')}
              </button>
            ) : (
              <button className="btn btn--ghost" onClick={stopCapturing}>
                {t('sp.stopBtn')}
              </button>
            )}
            {onCancel && (
              <button className="btn btn--ghost" onClick={onCancel}>
                {t('common.cancel')}
              </button>
            )}
          </div>
          <p className="muted signpad__note" style={{ fontSize: 12, marginTop: 10 }}>
            {t(lang === 'asl' ? 'sp.liveNoteAsl' : 'sp.liveNote')}
          </p>
        </>
      )}
    </div>
  )
}
