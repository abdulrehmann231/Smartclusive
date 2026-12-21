import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../store/auth'
import { useI18n } from '../store/i18n'
import { LangSwitcher } from './LangSwitcher'
import { ThemeToggle } from './ThemeToggle'
import { DEMO_MODE } from '../config'
import { setSignLang, useSignLang } from '../store/signLang'

const LINKS = [
  { to: '/', key: 'nav.home', end: true, icon: '🏠' },
  { to: '/learn/cards', key: 'nav.cards', icon: '🃏' },
  { to: '/words', key: 'nav.words', icon: '📖' },
  { to: '/learn/capture', key: 'nav.camera', icon: '📷' },
  { to: '/quiz', key: 'nav.quiz', icon: '🎯' },
  { to: '/videos', key: 'nav.videos', icon: '🎬' },
  { to: '/deck', key: 'nav.deck', icon: '📚' },
]

export function Nav() {
  const lang = useSignLang()
  const { student, logout } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()

  async function onLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="nav">
      <div className="nav__inner">
        <NavLink to="/" className="brand" aria-label="Smart Clusive">
          {/* Narrow bars show only the icon; otherwise the full logo with the wordmark. */}
          <img className="brand__icon" src="/logo/smartclusive-icon.svg" alt="" width={44} height={44} />
          <span>
            <div className="brand__name">
              <img className="brand__wordmark" src="/logo/smartclusive-logo.svg" alt="" width={162} height={45} />
            </div>
            <div className="brand__tag">{t('nav.tag', { sign: t(`sign.${lang}`) })}</div>
          </span>
        </NavLink>

        {student && (
          <nav className="nav__links">
            {LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) => 'nav__link' + (isActive ? ' active' : '')}
                title={t(l.key)}
              >
                <span className="nav__icon" aria-hidden="true">{l.icon}</span>
                <span className="nav__label">{t(l.key)}</span>
              </NavLink>
            ))}
          </nav>
        )}

        <div className="nav__right">
          <div className="sign-switch" role="group" aria-label={t('nav.signLang')}>
            {(['bisindo', 'asl'] as const).map((l) => (
              <button key={l} type="button" aria-pressed={lang === l} onClick={() => setSignLang(l)}>{l.toUpperCase()}</button>
            ))}
          </div>
          {student ? (
            <>
              <span className="pill pill--accent nav__user" title={student.name}>
                👤 {student.name.trim().split(/\s+/)[0]}
              </span>
              {DEMO_MODE ? (
                <span className="pill nav__demo">Demo</span>
              ) : (
                <button
                  className="btn btn--ghost btn--sm nav__logout"
                  style={{ color: '#fff', borderColor: 'rgba(255,255,255,.5)' }}
                  onClick={onLogout}
                  aria-label={t('nav.signout')}
                  title={t('nav.signout')}
                >
                  <span className="nav__logout-icon" aria-hidden="true">⏻</span>
                  <span className="nav__logout-text">{t('nav.signout')}</span>
                </button>
              )}
            </>
          ) : (
            !DEMO_MODE && (
              <NavLink to="/login" className="nav__link">
                {t('nav.signin')}
              </NavLink>
            )
          )}
          {/* Light / dark theme toggle */}
          <ThemeToggle />
          {/* Translation feature: Indonesian / English toggle, top-right of the nav */}
          <LangSwitcher />
        </div>
      </div>
    </header>
  )
}
