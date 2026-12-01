import type { Fingerspelling } from '../api/types'
import { useI18n } from '../store/i18n'
import { useSignLang } from '../store/signLang'

// Images that come with the word are ASL hand shapes; BISINDO photos are bundled with the app.
export function FingerspellReference({ fs }: { fs: Fingerspelling }) {
  const { t } = useI18n()
  const bisindo = useSignLang() === 'bisindo'
  const name = bisindo ? 'BISINDO' : 'ASL'
  return (
    <div className={'fs-panel' + (bisindo ? ' fs-panel--bisindo' : '')}>
      <div className="card__sub" style={{ marginBottom: 8 }}>{t('fs.ref', { word: fs.word, lang: name })}</div>
      <div className="fs-ref">
        {fs.letters.map((l, i) => (
          <div className="fs-letter" key={i}>
            <img className="fs-letter__img" alt={`${name} ${l.letter}`}
              src={bisindo ? `/mock/bisindo/letters/${l.letter.toUpperCase()}.jpg` : l.image} />
            <div className="fs-letter__box">{l.letter}</div>
          </div>
        ))}
      </div>
      {bisindo && <p className="muted fs-note">{t('fs.unverified')}</p>}
    </div>
  )
}
