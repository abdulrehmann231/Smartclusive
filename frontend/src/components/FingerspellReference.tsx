import type { Fingerspelling } from '../api/types'
import type { SignProgress } from '../services/signService'
import { useI18n } from '../store/i18n'

interface Props {
  fs: Fingerspelling
  // Live signing progress — drives the active-letter glow and completion badges.
  progress?: SignProgress | null
}

// Ordered per-letter ASL reference with real hand-shape images.
export function FingerspellReference({ fs, progress }: Props) {
  const { t } = useI18n()
  const matched = progress?.matched.length ?? 0
  const allDone = progress?.complete ?? false
  return (
    <div>
      <div className="card__sub" style={{ marginBottom: 10 }}>
        {t('fs.ref', { word: fs.word })}
      </div>
      <div className="fs-ref">
        {fs.letters.map((l, i) => {
          const done = allDone || i < matched
          const active = !allDone && i === matched
          return (
            <div
              className={'fs-letter' + (done ? ' fs-letter--done' : '') + (active ? ' fs-letter--active' : '')}
              key={i}
            >
              {done && <span className="fs-letter__check" aria-hidden>✓</span>}
              <img className="fs-letter__img" src={l.image} alt={`ASL ${l.letter}`} />
              <div className="fs-letter__box">{l.letter}</div>
              <div className="fs-letter__label">{t('fs.letterN', { n: i + 1 })}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
