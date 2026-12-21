import { Link } from 'react-router-dom'
import { useI18n } from '../store/i18n'
import { useSignLang } from '../store/signLang'
import { MascotSvg } from '../components/MascotSvg'

// Public first page before login: one message and two buttons.
export function Landing() {
  const { t } = useI18n()
  const lang = useSignLang()
  return (
    <div className="home-min">
      <MascotSvg size={150} wave />
      <h1 className="home-min__hook">{t('nav.hook')}</h1>
      <p className="home-min__tag">{t('nav.tag', { sign: t(`sign.${lang}`) })}</p>
      <p className="home-min__lead">{t('land.lead')}</p>
      <div className="home-min__actions">
        <Link to="/register" className="btn btn--accent btn--xl">{t('auth.register.btn')}</Link>
        <Link to="/login" className="btn btn--ghost btn--xl">{t('auth.signin')}</Link>
      </div>
    </div>
  )
}
