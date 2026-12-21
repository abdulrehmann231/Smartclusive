import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, RequireAuth, useAuth } from './store/auth'
import { I18nProvider, useI18n } from './store/i18n'
import { useSignLang } from './store/signLang'
import { ThemeProvider } from './store/theme'
import { Nav } from './components/Nav'
import { SignyGreeter } from './components/SignyGreeter'
import { ForgotPassword, Login, Register } from './pages/Auth'
import { Dashboard } from './pages/Dashboard'
import { Landing } from './pages/Landing'
import { Cards } from './pages/Cards'
import { WordBank } from './pages/WordBank'
import { Capture } from './pages/Capture'
import { Quiz } from './pages/Quiz'
import { Videos } from './pages/Videos'
import { Deck } from './pages/Deck'
import { Translate } from './pages/Translate'
import { DEMO_MODE } from './config'

const BisindoTest = lazy(() => import('./pages/BisindoTest'))

function Shell({ children }: { children: React.ReactNode }) {
  const { t } = useI18n()
  const lang = useSignLang()
  const { student } = useAuth()
  const firstName = (student?.name ?? '').trim().split(/\s+/)[0]
  useEffect(() => { document.title = `Smart Clusive — ${t('nav.tag', { sign: t(`sign.${lang}`) })}` }, [lang, t])
  return (
    <div className="app">
      <Nav />
      {children}
      <footer className="footer">
        <div className="footer__inner">
          <span>{t('footer.copy', { sign: t(`sign.${lang}`) })}</span>
          <span>{t('footer.tag')}</span>
        </div>
      </footer>
      {/* Signy waits in the corner of every page once the learner is signed in. */}
      {firstName && <SignyGreeter name={firstName} />}
    </div>
  )
}

const guard = (el: React.ReactNode) => <RequireAuth>{el}</RequireAuth>

// Home: a short welcome page when logged out, the dashboard when in.
function Home() {
  const { student, loading } = useAuth()
  if (loading) return <div className="state"><div className="spinner" />…</div>
  return student ? <Dashboard /> : <Landing />
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
      <I18nProvider>
      <AuthProvider>
        <Shell>
          <Routes>
            {/* Demo mode hides auth: these paths fall through to the catch-all redirect. */}
            {!DEMO_MODE && <Route path="/login" element={<Login />} />}
            {!DEMO_MODE && <Route path="/register" element={<Register />} />}
            {!DEMO_MODE && <Route path="/forgot-password" element={<ForgotPassword />} />}
            <Route path="/" element={<Home />} />
            <Route path="/learn/cards" element={guard(<Cards />)} />
            <Route path="/words" element={guard(<WordBank />)} />
            <Route path="/learn/capture" element={guard(<Capture />)} />
            <Route path="/test" element={guard(<Suspense fallback={<p>Loading BISINDO test…</p>}><BisindoTest /></Suspense>)} />
            <Route path="/v2/test" element={guard(<Suspense fallback={<p>Loading BISINDO test…</p>}><BisindoTest /></Suspense>)} />
            <Route path="/quiz" element={guard(<Quiz />)} />
            <Route path="/videos" element={guard(<Videos />)} />
            <Route path="/deck" element={guard(<Deck />)} />
            <Route path="/translate" element={guard(<Translate />)} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Shell>
      </AuthProvider>
      </I18nProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}
