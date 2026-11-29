import { useEffect, useRef, useState } from 'react'
import { bisindoFrameContext, classifyBisindo, letters, loadBisindoModel } from '../services/bisindo'
import './BisindoTest.css'

const ATTEMPT_MS = 5000
const HOLD_MS = 250
const SAMPLE_MS = 100

type Outcome = 'correct' | 'wrong' | 'retry'
type Attempt = { outcome: Outcome; target: string; letter: string | null; elapsed: number }
const emptyCounts = { correct: 0, wrong: 0, retry: 0 }

export default function BisindoTest() {
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const clip = useRef<string | null>(null)
  const generation = useRef(0)
  const timer = useRef<number>()
  const [target, setTarget] = useState('T')
  const [source, setSource] = useState<'camera' | 'video' | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('Choose a letter and start your camera, or load a video.')
  const [counts, setCounts] = useState(emptyCounts)
  const [last, setLast] = useState<Attempt | null>(null)

  function cancelAttempt() {
    generation.current++
    window.clearTimeout(timer.current)
  }

  function releaseSource() {
    stream.current?.getTracks().forEach(track => track.stop())
    stream.current = null
    if (clip.current) URL.revokeObjectURL(clip.current)
    clip.current = null
  }

  useEffect(() => () => { cancelAttempt(); releaseSource() }, [])

  function stop() {
    cancelAttempt()
    const player = video.current
    if (player) {
      player.pause()
      player.srcObject = null
      player.removeAttribute('src')
      player.load()
    }
    releaseSource()
    setSource(null)
    setBusy(false)
    setMessage('Camera and video stopped.')
  }

  async function startCamera() {
    stop()
    const run = generation.current
    setBusy(true)
    setMessage('Waiting for camera permission…')
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access requires HTTPS or localhost.')
      const camera = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      })
      if (run !== generation.current || !video.current) {
        camera.getTracks().forEach(track => track.stop())
        return
      }
      stream.current = camera
      video.current.srcObject = camera
      await video.current.play()
      if (run !== generation.current) return
      setSource('camera')
      setMessage('Camera ready. Keep your hands in view, then start an attempt.')
    } catch (error) {
      if (run !== generation.current) return
      stop()
      setMessage(error instanceof Error ? error.message : 'Could not start the camera.')
    } finally {
      if (run === generation.current) setBusy(false)
    }
  }

  function openClip(file: File) {
    stop()
    const player = video.current
    if (!player) return
    clip.current = URL.createObjectURL(file)
    player.src = clip.current
    setSource('video')
    setMessage('Seek to the sign you want to try, then start an attempt.')
  }

  async function startAttempt() {
    const player = video.current
    if (!player || !source || busy) return
    cancelAttempt()
    const run = generation.current
    setBusy(true)
    setLast(null)
    setMessage('Loading the recognition model…')

    function fail() {
      if (run !== generation.current) return
      cancelAttempt()
      if (source === 'video') player?.pause()
      setBusy(false)
      setMessage('Recognition could not run. Check the video or reload the page and try again.')
    }

    try {
      const model = await loadBisindoModel()
      if (run !== generation.current) return
      if (source === 'video') {
        if (player.ended) player.currentTime = 0
        await player.play()
        if (run !== generation.current) return
      }
      const ctx = bisindoFrameContext()
      const start = performance.now()
      let lastFrame = -1
      let candidate: string | null = null
      let candidateSince = 0
      let consecutive = 0
      setMessage(`Hold BISINDO ${target} steady.`)

      function finish(letter: string | null) {
        const outcome = letter === null ? 'retry' : letter === target ? 'correct' : 'wrong'
        setLast({ outcome, target, letter, elapsed: Math.round(performance.now() - start) })
        setCounts(previous => ({ ...previous, [outcome]: previous[outcome] + 1 }))
        setMessage(outcome === 'correct' ? `Correct. That’s ${target}.`
          : outcome === 'wrong' ? `That looks like ${letter}. Try ${target} again.`
            : 'Try again. Keep your hands in view and hold the sign steady.')
        if (source === 'video') player?.pause()
        setBusy(false)
      }

      async function sample() {
        if (run !== generation.current || !player) return
        try {
          if (player.ended || performance.now() - start >= ATTEMPT_MS) return finish(null)
          if (player.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && player.currentTime !== lastFrame) {
            lastFrame = player.currentTime
            const { letter } = await classifyBisindo(model, player, ctx)
            if (run !== generation.current) return
            const now = performance.now()
            if (letter === null || candidate !== letter) {
              candidate = letter
              candidateSince = now
              consecutive = letter === null ? 0 : 1
            } else {
              consecutive++
            }
            if (letter && consecutive >= 3 && now - candidateSince >= HOLD_MS) return finish(letter)
          }
          timer.current = window.setTimeout(sample, SAMPLE_MS)
        } catch { fail() }
      }
      void sample()
    } catch { fail() }
  }

  return (
    <main className="bisindo-test">
      <header>
        <h1>BISINDO camera test</h1>
        <p>Practice A–Z with the camera or replay a video on this device.</p>
      </header>
      <div className="bisindo-test__layout">
        <section className="bisindo-test__camera" aria-label="Video preview">
          <video ref={video} aria-label="BISINDO video preview" muted playsInline
            controls={source === 'video' && !busy} data-mirror={source === 'camera'}
            onError={() => {
              if (!clip.current) return
              stop()
              setMessage('This video could not be opened. Try a supported MP4 or WebM file.')
            }} />
          {!source && <span className="bisindo-test__placeholder">Camera or video preview</span>}
        </section>
        <section className="bisindo-test__panel" aria-label="Practice controls">
          <label htmlFor="bisindo-target">Target letter</label>
          <select id="bisindo-target" value={target} disabled={busy} onChange={e => setTarget(e.target.value)}>
            {letters.map(letter => <option key={letter}>{letter}</option>)}
          </select>
          <div className="bisindo-test__sources">
            <button type="button" className="btn btn--ghost" disabled={busy || source === 'camera'}
              onClick={startCamera}>Start camera</button>
            <label className="bisindo-test__file">Load video
              <input type="file" accept="video/*" disabled={busy} onChange={e => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) openClip(file)
              }} />
            </label>
          </div>
          <div className="bisindo-test__sources">
            <button type="button" className="btn btn--primary" disabled={!source || busy}
              onClick={startAttempt}>Start attempt</button>
            <button type="button" className="btn btn--ghost" disabled={!source && !busy}
              onClick={stop}>Stop</button>
          </div>
          <p className="bisindo-test__status" role="status">{message}</p>
          {last && <p className="bisindo-test__last">
            Target {last.target} · {last.letter ? `Detected ${last.letter}` : 'No letter committed'} · {(last.elapsed / 1000).toFixed(2)} s
          </p>}
        </section>
      </div>
      <dl className="bisindo-test__counts" aria-label="Attempt totals">
        <div><dt>Correct</dt><dd>{counts.correct}</dd></div>
        <div><dt>Wrong letter</dt><dd>{counts.wrong}</dd></div>
        <div><dt>Retry</dt><dd>{counts.retry}</dd></div>
      </dl>
    </main>
  )
}
