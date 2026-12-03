import { useState } from 'react'
import { api } from '../api/client'
import type { DetectResult } from '../api/types'
import { useI18n } from '../store/i18n'
import { useAuth } from '../store/auth'
import { useSignLang } from '../store/signLang'
import { langsOf, learnedLangs, recordLearned } from '../services/learnedLang'
import { DEMO_MODE } from '../config'
import { ObjectPicker } from '../components/ObjectPicker'
import { chosenWord, tidyDetection } from '../services/classroomWords'
import { Alert } from '../components/StateViews'
import { Pic } from '../components/Pic'
import { CameraView } from '../components/CameraView'
import { FingerspellReference } from '../components/FingerspellReference'
import { SignPad } from '../components/SignPad'

const BOX = 0.8 // guide side relative to the camera view

type Step = 'intro' | 'camera' | 'review' | 'detecting' | 'notfound' | 'detected' | 'sign' | 'done'

export function Capture() {
  const { t } = useI18n()
  const { student } = useAuth()
  const lang = useSignLang()
  const [step, setStep] = useState<Step>('intro')
  const [captureSignal, setCaptureSignal] = useState(0)
  const [photo, setPhoto] = useState<string | null>(null)
  const [result, setResult] = useState<DetectResult | null>(null)
  const [deckMsg, setDeckMsg] = useState('')
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [picking, setPicking] = useState(false)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [luma, setLuma] = useState<number | null>(null)

  function reset() {
    setStep('camera')
    setPhoto(null)
    setResult(null)
    setDeckMsg('')
    setError('')
    setPicking(false)
    setSuggestions([])
  }

  function takePhoto() {
    setCaptureSignal((n) => n + 1)
  }

  async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
    const res = await fetch(dataUrl)
    return res.blob()
  }

  function onCaptured(dataUrl: string) {
    setError('')
    setPhoto(dataUrl)
    setStep('review')
  }

  // Nothing is sent until the learner confirms the photo.
  async function usePhoto() {
    if (!photo) return
    setStep('detecting')
    try {
      const blob = await dataUrlToBlob(photo)
      const res = tidyDetection(await api.detect(blob))
      setResult(res)
      setSuggestions((res.guesses ?? []).map((g) => g.english))
      setStep(res.detected ? 'detected' : 'notfound')
    } catch {
      setError(t('cap.errDetect'))
      setStep('camera')
    }
  }

  function choose(english: string) {
    setResult(chosenWord(english))
    setPicking(false)
    setStep('detected')
  }

  // After a manual choice `result` has no guesses, so remember them for "Not this?".
  const guesses = suggestions.filter((g) => g !== result?.english)

  async function onSigned() {
    if (!result?.detected) return
    setError('')
    try {
      const res = await api.addToDeck({
        indonesian: result.indonesian!,
        english: result.english!,
        image: '', // the backend draws its own picture; the photo need not leave this step
        lang,
      })
      const displayWord = `${result.indonesian!} (${result.english!})`
      const isNewHere = student ? recordLearned(student.id, result.english!, lang) : !res.duplicate
      const isNew = res.signAdded ?? isNewHere
      setDeckMsg(isNew ? t('cards.addedDeck', { word: displayWord, lang: lang.toUpperCase() }) : t('cards.duplicate', { lang: lang.toUpperCase() }))
      setStep('done')
    } catch {
      setError(t('cap.errSave'))
    }
  }

  return (
    <div className={'page ' + (step === 'sign' ? 'page--split' : 'page--mid' + (step === 'notfound' || picking ? ' page--pick' : ''))}>
      <div className="page-head page-head--pic">
        <Pic emoji="📷" hue={205} size="md" />
        <div>
          <div className="eyebrow">{t('cap.eyebrow')}</div>
          <h1>{t('cap.title')}</h1>
        </div>
      </div>

      <div className="card card--pad-lg">
        {step === 'intro' && (
          <div className="center cap-intro">
            <div className="cap-intro__icon" aria-hidden="true">📷</div>
            <div className="card__title">{t('cap.introTitle')}</div>
            <p className="muted">{t('cap.introText')}</p>
            <button className="btn btn--accent btn--xl" onClick={() => setStep('camera')}>{t('cap.startCamera')}</button>
          </div>
        )}

        {(step === 'review' || step === 'detecting') && photo && (
          <div className="center">
            <div className="camera camera--photo"><img src={photo} alt={t('cap.reviewTitle')} /></div>
            {step === 'detecting' ? <Alert kind="info">{t('cap.detecting')}</Alert> : (
              <>
                <div className="card__title">{t('cap.reviewTitle')}</div>
                <div className="row cap-actions">
                  <button className="btn btn--primary" onClick={usePhoto}>{t('cap.usePhoto')}</button>
                  <button className="btn btn--ghost" onClick={reset}>{t('cap.retake')}</button>
                </div>
              </>
            )}
          </div>
        )}

        {step === 'camera' && (
          <>
            <CameraView active facing="environment" cropBox={BOX} overlay={ready && (
              <div className="cap-box" style={{ height: `${BOX * 100}%` }}><span>{t('cap.boxHint')}</span></div>
            )} canFlip onReadyChange={setReady} onLuma={setLuma}
              onCapture={onCaptured} onCaptureError={() => setError(t('cam.hintPhoto'))} captureSignal={captureSignal} />
            {error && <Alert kind="error">{error}</Alert>}
            {ready && luma !== null && luma < 60 && (
              <div className="alert signpad__dark cap-dark" role="status">💡 {t('cap.dark')}</div>
            )}
            <div className="center mt">
              <button className="btn btn--accent" onClick={takePhoto} disabled={!ready && !DEMO_MODE}>{t('cap.take')}</button>
            </div>
          </>
        )}

        {step === 'notfound' && (
          <div className="cap-split">
            <div className="center">
              {photo && <img className="thumb" src={photo} alt="" />}
              <Alert kind="info">{t('cap.notFound')}</Alert>
              <p className="muted">{t('cap.notClassifiedHint')}</p>
              <button className="btn btn--ghost" onClick={reset}>{t('cap.retake')}</button>
            </div>
            <ObjectPicker onPick={choose} suggestions={guesses} />
          </div>
        )}

        {step === 'detected' && result?.detected && (
          <div className={picking ? 'cap-split' : undefined}>
          <div>
            <div className="camera camera--photo">
              {photo && <img src={photo} alt="objek" />}
              {result.box && (
                <div
                  className="camera__box"
                  style={{
                    left: `${result.box.x * 100}%`,
                    top: `${result.box.y * 100}%`,
                    width: `${result.box.w * 100}%`,
                    height: `${result.box.h * 100}%`,
                  }}
                >
                  <span className="camera__box-label">{result.english}</span>
                </div>
              )}
            </div>

            <div className="row row--between">
              <div>
                <div className="deck-word__id" style={{ textTransform: 'capitalize' }}>{result.indonesian}</div>
                <div className="deck-word__en">{result.english}</div>
              </div>
              <span className="pill">{result.source === 'dictionary' ? t('cap.dict') : t('cap.translated')}</span>
            </div>

            {result.english && langsOf(learnedLangs(student?.id ?? ''), result.english).includes(lang) && <Alert kind="info">{t('cards.duplicate', { lang: lang.toUpperCase() })}</Alert>}

            <div className="row mt">
              <button className="btn btn--primary" onClick={() => setStep('sign')}>{t('cap.continueSign')}</button>
              <button className="btn btn--ghost" onClick={() => setPicking((v) => !v)} aria-expanded={picking}>{t('cap.notThis')}</button>
              <button className="btn btn--ghost" onClick={reset}>{t('cap.retake')}</button>
            </div>
          </div>
          {picking && <ObjectPicker onPick={choose} suggestions={guesses} />}
          </div>
        )}

        {step === 'sign' && result?.fingerspelling && (
          <div className="fs-split">
            <FingerspellReference fs={result.fingerspelling} />
            {error && (
              <div className="alert alert--error">
                <span>{error}</span>
                <button className="btn btn--ghost" onClick={onSigned}>{t('common.retry')}</button>
              </div>
            )}
            <SignPad target={result.fingerspelling.word} kind="word" onComplete={onSigned} onCancel={reset} />
          </div>
        )}

        {step === 'done' && (
          <div className="center">
            <div className="state__icon">🎉</div>
            <Alert kind="success">{deckMsg}</Alert>
            <button className="btn btn--primary mt" onClick={reset}>{t('cap.another')}</button>
          </div>
        )}
      </div>
    </div>
  )
}
