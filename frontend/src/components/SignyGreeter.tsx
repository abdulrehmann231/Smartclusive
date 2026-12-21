import { useEffect, useRef, useState } from 'react'
import { Mascot } from './Mascot'
import { useI18n } from '../store/i18n'

const BUBBLE_MS = 4500

/** Say a short English line out loud, when the browser can. Hearing learners also hear the pronunciation. */
function speak(text: string) {
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined
  if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return
  const line = new SpeechSynthesisUtterance(text)
  line.lang = 'en-US'
  line.rate = 0.95
  line.pitch = 1.2
  // Pick an English voice by hand: some browsers ignore `lang` and read in the system language.
  const voices = synth.getVoices()
  const voice = voices.find((v) => /^en[-_]US/i.test(v.lang)) ?? voices.find((v) => /^en/i.test(v.lang))
  if (voice) line.voice = voice
  // Chrome drops an utterance queued right after cancel(), and can get stuck paused.
  const busy = synth.speaking || synth.pending
  if (busy) synth.cancel()
  synth.resume()
  window.setTimeout(() => synth.speak(line), busy ? 120 : 0)
}

// Chrome loads its voices late; asking once early makes them ready for the first tap.
if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.getVoices()

/**
 * Signy in the bottom corner of the page. Tapping it makes Signy wave and greet
 * the learner by name, in a speech bubble and out loud.
 */
export function SignyGreeter({ name }: { name: string }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [waves, setWaves] = useState(0)
  const timer = useRef<number | null>(null)
  const hello = t('signy.hello', { name })

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    window.speechSynthesis?.cancel()
  }, [])

  function greet() {
    setOpen(true)
    setWaves((n) => n + 1)
    speak(hello.replace(/[^\p{L}\p{N}\s,.!?']/gu, '').trim())
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setOpen(false), BUBBLE_MS)
  }

  return (
    <div className="signy-greeter">
      {open && (
        <div className="signy-greeter__bubble" role="status">
          <b>{hello}</b>
          <span>{t('signy.sub')}</span>
        </div>
      )}
      <button type="button" className="signy-greeter__btn" onClick={greet} aria-label={t('signy.label')} title={t('signy.label')}>
        {/* A new key restarts the wave on every tap. */}
        <Mascot key={waves} animation="wave" size={130} />
      </button>
    </div>
  )
}
