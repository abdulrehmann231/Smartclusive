import { useEffect, useRef } from 'react'
import type { Fingerspelling } from '../api/types'
import { useI18n } from '../store/i18n'
import { useSignLang } from '../store/signLang'

/**
 * The hand shapes for a word, next to the camera: the letter to sign now is shown
 * big, the whole word as a strip of small pictures that tick off as they are signed.
 */
export function LetterGuide({ fs, done = 0 }: { fs: Fingerspelling; done?: number }) {
  const { t } = useI18n()
  const bisindo = useSignLang() === 'bisindo'
  const name = bisindo ? 'BISINDO' : 'ASL'
  const src = (l: Fingerspelling['letters'][number]) => (bisindo ? `/mock/bisindo/letters/${l.letter.toUpperCase()}.jpg` : l.image)
  const finished = done >= fs.letters.length
  const current = fs.letters[Math.min(done, fs.letters.length - 1)]
  const stripRef = useRef<HTMLOListElement>(null)

  // Keep the current letter in view on long phrases.
  useEffect(() => {
    const el = stripRef.current?.querySelector<HTMLElement>('.is-now')
    el?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, [done])

  if (!current) return null
  return (
    <div className={'lguide' + (bisindo ? ' lguide--bisindo' : '')}>
      <div className={'lguide__now' + (finished ? ' is-done' : '')}>
        <img src={src(current)} alt={`${name} ${current.letter}`} />
        <div className="lguide__now-text">
          <small>{finished ? t('lg.allDone') : t('lg.signNow', { lang: name })}</small>
          <b>{finished ? '✅' : current.letter}</b>
          <span>{t('lg.count', { a: Math.min(done + 1, fs.letters.length), b: fs.letters.length })}</span>
        </div>
      </div>
      <ol className="lguide__strip" ref={stripRef} aria-label={t('fs.ref', { word: fs.word, lang: name })}>
        {fs.letters.map((l, i) => (
          <li key={i} className={i < done ? 'is-done' : i === done ? 'is-now' : ''}>
            <img src={src(l)} alt="" loading="lazy" />
            <span>{i < done ? '✓' : l.letter}</span>
          </li>
        ))}
      </ol>
      {bisindo && <p className="muted fs-note">{t('fs.unverified')}</p>}
    </div>
  )
}
