import type { Fingerspelling } from '../api/types'
import { useI18n } from '../store/i18n'
import { useSignLang } from '../store/signLang'

// The reference images are ASL hand shapes, so BISINDO shows plain letters.
export function FingerspellReference({ fs }: { fs: Fingerspelling }) {
  const { t } = useI18n()
  const lang = useSignLang()
  if (lang === 'asl') {
    return (
      <div className="fs-panel">
        <div className="card__sub" style={{ marginBottom: 8 }}>{t('fs.ref', { word: fs.word, lang: 'ASL' })}</div>
        <div className="fs-ref">
          {fs.letters.map((l, i) => (
            <div className="fs-letter" key={i}>
              <img className="fs-letter__img" src={l.image} alt={`ASL ${l.letter}`} />
              <div className="fs-letter__box">{l.letter}</div>
            </div>
          ))}
        </div>
      </div>
    )
  }
  return (
    <div className="fs-panel">
      <div className="card__sub" style={{ marginBottom: 8 }}>{t('fs.ref', { word: fs.word, lang: 'BISINDO' })}</div>
      <p className="muted" style={{ fontSize: 12, margin: '6px 0 0' }}>{t('fs.noImages')}</p>
    </div>
  )
}
