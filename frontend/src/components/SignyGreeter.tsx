import { useEffect, useRef, useState } from 'react'
import { Mascot } from './Mascot'
import { useI18n } from '../store/i18n'

const BUBBLE_MS = 4500

/**
 * Signy in the bottom corner of the page. Tapping it makes Signy wave and greet
 * the learner by name in a speech bubble (text only, no sound).
 */
export function SignyGreeter({ name }: { name: string }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [waves, setWaves] = useState(0)
  const timer = useRef<number | null>(null)
  const hello = t('signy.hello', { name })

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current)
  }, [])

  function greet() {
    setOpen(true)
    setWaves((n) => n + 1)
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
        <Mascot key={waves} animation="wave" size={110} />
      </button>
    </div>
  )
}
