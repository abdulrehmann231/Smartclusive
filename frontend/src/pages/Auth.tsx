import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../store/auth'
import { useI18n } from '../store/i18n'
import { useSignLang } from '../store/signLang'
import { Alert } from '../components/StateViews'
import { Mascot } from '../components/Mascot'
import { MascotSvg } from '../components/MascotSvg'
import { PasswordInput } from '../components/PasswordInput'

function validEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
}

function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const { login, register } = useAuth()
  const { t } = useI18n()
  const lang = useSignLang()
  const navigate = useNavigate()
  const isRegister = mode === 'register'

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string }>({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  function validate() {
    const e: typeof errors = {}
    if (isRegister && name.trim().length < 2) e.name = t('auth.errName')
    if (!validEmail(email)) e.email = t('auth.errEmail')
    if (!password) e.password = t('auth.errPassword')
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault()
    setFormError('')
    if (!validate()) return
    setBusy(true)
    try {
      if (isRegister) await register(name.trim(), email, password)
      else await login(email, password)
      navigate('/', { replace: true })
    } catch (err: any) {
      if (err?.error === 'email_taken') setFormError(t('auth.errTaken'))
      else if (err?.error === 'invalid_credentials') setFormError(t('auth.errInvalid'))
      else setFormError(t('auth.errGeneric'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page page--narrow">
      <div className="center anim-up" style={{ marginBottom: 18 }}>
        <div style={{ marginBottom: 6 }}>
          <Mascot animation="sign" size={96} />
        </div>
        <p className="auth-hook">{t('nav.hook')}</p>
        <p className="auth-tag">{t('nav.tag', { sign: t(`sign.${lang}`) })}</p>
        <h1 style={{ marginBottom: 4 }}>{isRegister ? t('auth.register') : t('auth.signin')}</h1>
        <p className="muted">{t('auth.subtitle', { sign: t(`sign.${lang}`) })}</p>
      </div>

      <form className="card card--pad-lg" onSubmit={onSubmit} noValidate>
        {formError && <Alert kind="error">{formError}</Alert>}

        {isRegister && (
          <div className="field">
            <label htmlFor="name">{t('auth.name')}</label>
            <input
              id="name"
              className={'input' + (errors.name ? ' input--error' : '')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('auth.namePlaceholder')}
            />
            {errors.name && <div className="field__error">{errors.name}</div>}
          </div>
        )}

        <div className="field">
          <label htmlFor="email">{t('auth.email')}</label>
          <input
            id="email"
            type="email"
            className={'input' + (errors.email ? ' input--error' : '')}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('auth.emailPlaceholder')}
          />
          {errors.email && <div className="field__error">{errors.email}</div>}
        </div>

        <div className="field">
          <label htmlFor="password">{t('auth.password')}</label>
          <PasswordInput
            id="password"
            className={'input' + (errors.password ? ' input--error' : '')}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
          {errors.password && <div className="field__error">{errors.password}</div>}
          {!isRegister && (
            <div className="mt" style={{ fontSize: 14 }}>
              <Link to="/forgot-password">{t('auth.forgot')}</Link>
            </div>
          )}
        </div>

        <button className="btn btn--primary btn--block mt" disabled={busy}>
          {busy ? t('auth.processing') : isRegister ? t('auth.register.btn') : t('auth.signin')}
        </button>

        <p className="center mt muted" style={{ fontSize: 14 }}>
          {isRegister ? (
            <>
              {t('auth.haveAccount')} <Link to="/login">{t('auth.signin')}</Link>
            </>
          ) : (
            <>
              {t('auth.noAccount')} <Link to="/register">{t('auth.register.btn')}</Link>
            </>
          )}
        </p>
      </form>
    </div>
  )
}

export function Login() {
  return <AuthForm mode="login" />
}
export function Register() {
  return <AuthForm mode="register" />
}

const RESEND_SECONDS = 60

type ResetStep = 'email' | 'code' | 'password'
const RESET_STEPS: ResetStep[] = ['email', 'code', 'password']
const STEP_LABEL: Record<ResetStep, string> = {
  email: 'auth.forgot.stepEmail',
  code: 'auth.forgot.stepCode',
  password: 'auth.forgot.stepPassword',
}

function ResetProgress({ step }: { step: ResetStep }) {
  const { t } = useI18n()
  const current = RESET_STEPS.indexOf(step)
  return (
    <ol className="reset-steps" aria-label={t('auth.forgot.title')}>
      {RESET_STEPS.map((s, i) => (
        <li
          key={s}
          className={'reset-steps__item' + (i < current ? ' is-done' : i === current ? ' is-active' : '')}
          aria-current={i === current ? 'step' : undefined}
        >
          <span className="reset-steps__dot">{i < current ? '✓' : i + 1}</span>
          <span className="reset-steps__label">{t(STEP_LABEL[s])}</span>
        </li>
      ))}
    </ol>
  )
}

export function ForgotPassword() {
  const { requestPasswordReset, verifyResetCode, resetPassword } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()

  const [step, setStep] = useState<ResetStep>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<{ email?: string; code?: string; password?: string; confirm?: string }>({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [wait, setWait] = useState(0)

  useEffect(() => {
    if (wait <= 0) return
    const id = window.setTimeout(() => setWait((w) => w - 1), 1000)
    return () => window.clearTimeout(id)
  }, [wait])

  function goTo(next: ResetStep) {
    setStep(next)
    setErrors({})
    setFormError('')
  }

  async function sendCode(ev?: React.FormEvent) {
    ev?.preventDefault()
    setFormError('')
    if (!validEmail(email.trim())) {
      setErrors({ email: t('auth.errEmail') })
      return
    }
    setErrors({})
    setBusy(true)
    try {
      await requestPasswordReset(email.trim())
      setCode('')
      goTo('code')
      setWait(RESEND_SECONDS)
    } catch (err: any) {
      if (err?.error === 'email_unavailable') setFormError(t('auth.errEmailUnavailable'))
      else setFormError(t('auth.errGeneric'))
    } finally {
      setBusy(false)
    }
  }

  async function checkCode(ev: React.FormEvent) {
    ev.preventDefault()
    setFormError('')
    if (!/^\d{6}$/.test(code)) {
      setErrors({ code: t('auth.errCode') })
      return
    }
    setErrors({})
    setBusy(true)
    try {
      await verifyResetCode(email.trim(), code)
      goTo('password')
    } catch (err: any) {
      if (err?.error === 'invalid_code') setFormError(t('auth.errCodeInvalid'))
      else setFormError(t('auth.errGeneric'))
    } finally {
      setBusy(false)
    }
  }

  async function savePassword(ev: React.FormEvent) {
    ev.preventDefault()
    setFormError('')
    const e: typeof errors = {}
    if (!password) e.password = t('auth.errPassword')
    else if (password.length < 6) e.password = t('auth.errPasswordShort')
    if (confirm !== password) e.confirm = t('auth.errPasswordMismatch')
    setErrors(e)
    if (Object.keys(e).length) return
    setBusy(true)
    try {
      await resetPassword(email.trim(), code, password)
      navigate('/', { replace: true })
    } catch (err: any) {
      if (err?.error === 'invalid_code') {
        // Expired while typing: go back so the learner can ask for a new code.
        setCode('')
        goTo('code')
        setFormError(t('auth.errCodeInvalid'))
      } else if (err?.error === 'weak_password') setFormError(t('auth.errPasswordShort'))
      else setFormError(t('auth.errGeneric'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page page--narrow">
      <div className="center anim-up" style={{ marginBottom: 18 }}>
        <div style={{ marginBottom: 6 }}>
          <MascotSvg size={92} float />
        </div>
        <h1 style={{ marginBottom: 4 }}>{t('auth.forgot.title')}</h1>
        {step === 'email' && <p className="muted">{t('auth.forgot.subtitle')}</p>}
      </div>

      <ResetProgress step={step} />

      {step === 'email' && (
        <form className="card card--pad-lg" onSubmit={sendCode} noValidate>
          {formError && <Alert kind="error">{formError}</Alert>}

          <div className="field">
            <label htmlFor="fp-email">{t('auth.email')}</label>
            <input
              id="fp-email"
              type="email"
              autoComplete="email"
              autoFocus
              className={'input' + (errors.email ? ' input--error' : '')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('auth.emailPlaceholder')}
            />
            {errors.email && <div className="field__error">{errors.email}</div>}
          </div>

          <button className="btn btn--primary btn--block mt" disabled={busy}>
            {busy ? t('auth.processing') : t('auth.forgot.sendBtn')}
          </button>

          <p className="center mt muted" style={{ fontSize: 14 }}>
            <Link to="/login">{t('auth.backToSignin')}</Link>
          </p>
        </form>
      )}

      {step === 'code' && (
        <form className="card card--pad-lg" onSubmit={checkCode} noValidate>
          {formError ? (
            <Alert kind="error">{formError}</Alert>
          ) : (
            <Alert kind="info">{t('auth.forgot.sent', { email: email.trim() })}</Alert>
          )}

          <div className="field">
            <label htmlFor="fp-code">{t('auth.forgot.code')}</label>
            <input
              id="fp-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              maxLength={6}
              className={'input input--code' + (errors.code ? ' input--error' : '')}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••••"
            />
            {errors.code && <div className="field__error">{errors.code}</div>}
          </div>

          <button className="btn btn--primary btn--block mt" disabled={busy}>
            {busy ? t('auth.processing') : t('auth.forgot.checkBtn')}
          </button>

          <p className="center mt muted" style={{ fontSize: 14 }}>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              disabled={busy || wait > 0}
              onClick={() => sendCode()}
            >
              {wait > 0 ? t('auth.forgot.resendIn', { s: wait }) : t('auth.forgot.resend')}
            </button>{' '}
            <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => goTo('email')}>
              {t('auth.forgot.changeEmail')}
            </button>
          </p>
        </form>
      )}

      {step === 'password' && (
        <form className="card card--pad-lg" onSubmit={savePassword} noValidate>
          {formError ? (
            <Alert kind="error">{formError}</Alert>
          ) : (
            <Alert kind="success">{t('auth.forgot.codeOk')}</Alert>
          )}

          <div className="field">
            <label htmlFor="fp-password">{t('auth.newPassword')}</label>
            <PasswordInput
              id="fp-password"
              autoComplete="new-password"
              autoFocus
              className={'input' + (errors.password ? ' input--error' : '')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
            {errors.password && <div className="field__error">{errors.password}</div>}
          </div>

          <div className="field">
            <label htmlFor="fp-confirm">{t('auth.confirmPassword')}</label>
            <PasswordInput
              id="fp-confirm"
              autoComplete="new-password"
              className={'input' + (errors.confirm ? ' input--error' : '')}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="••••••••"
            />
            {errors.confirm && <div className="field__error">{errors.confirm}</div>}
          </div>

          <button className="btn btn--primary btn--block mt" disabled={busy}>
            {busy ? t('auth.processing') : t('auth.forgot.btn')}
          </button>
        </form>
      )}
    </div>
  )
}
