import { useState, type InputHTMLAttributes } from 'react'
import { useI18n } from '../store/i18n'

/** A password field with an eye button that shows or hides what was typed. */
export function PasswordInput(props: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  const { t } = useI18n()
  const [shown, setShown] = useState(false)
  const label = shown ? t('auth.hidePassword') : t('auth.showPassword')
  return (
    <div className="pw">
      <input {...props} type={shown ? 'text' : 'password'} />
      <button type="button" className="pw__eye" onClick={() => setShown((s) => !s)}
        aria-label={label} title={label} aria-pressed={shown} aria-controls={props.id}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
          {shown && <path d="M3 3l18 18" />}
        </svg>
      </button>
    </div>
  )
}
