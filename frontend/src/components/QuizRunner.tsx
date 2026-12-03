import { useCallback, useState } from 'react'
import type { QuizItem } from '../api/types'
import { api } from '../api/client'
import { SignPad } from './SignPad'
import { Confetti } from './Confetti'
import { useI18n } from '../store/i18n'
import { useAuth } from '../store/auth'
import { useSignLang } from '../store/signLang'
import { recordLearned } from '../services/learnedLang'
import { findWord } from '../data/vocabulary'
import type { SignProgress } from '../services/signService'
import { Pic } from './Pic'

interface Props {
  quizId: string
  items: QuizItem[]
  onExit: () => void
  title?: string
}

// Iterates quiz items by kind, each verified via SignPad (fingerspelling-recognition),
// then shows a score summary (sign-quiz spec).
export function QuizRunner({ quizId, items, onExit, title }: Props) {
  const { t } = useI18n()
  const { student } = useAuth()
  const lang = useSignLang()
  const [idx, setIdx] = useState(0)
  const [results, setResults] = useState<boolean[]>([])
  const [summary, setSummary] = useState<{ correct: number; incorrect: number; total: number } | null>(null)
  const [signed, setSigned] = useState<SignProgress | null>(null)
  const onProgress = useCallback((p: SignProgress) => setSigned(p), [])

  const item = items[idx]
  const kindLabel = (k: string) => t(k === 'letter' ? 'qr.letter' : k === 'number' ? 'qr.number' : 'qr.word')

  async function record(correct: boolean) {
    await api.quizAnswer(quizId, item.id, correct)
    if (correct && item.kind === 'word' && student) recordLearned(student.id, item.prompt, lang)
    const next = [...results, correct]
    setResults(next)
    if (idx + 1 < items.length) {
      setIdx(idx + 1)
    } else {
      const res = await api.quizFinish(quizId, next)
      setSummary(res)
    }
  }

  const head = (
    <header className="studio__bar">
      <button className="studio__back" onClick={onExit} aria-label={t('common.cancel')} title={t('common.cancel')}>←</button>
      <span className="studio__cat" style={{ '--h': 45 } as React.CSSProperties}>
        <span aria-hidden="true">🎯</span>
        <b>{title ?? t('quiz.running')}</b>
        <small>{t('qr.question', { a: Math.min(idx + 1, items.length), b: items.length })}</small>
      </span>
      <div className="quiz-dots" aria-hidden="true">
        {items.map((it, i) => (
          <span key={it.id} className={i < results.length ? (results[i] ? 'is-ok' : 'is-bad') : i === idx && !summary ? 'is-now' : ''} />
        ))}
      </div>
      {!summary && (
        <button className="btn btn--ghost btn--sm studio__skip" title={t('qr.cantDo')} onClick={() => record(false)}>
          {t('qr.skip')} ⏭
        </button>
      )}
    </header>
  )

  if (summary) {
    const pct = Math.round((summary.correct / summary.total) * 100)
    return (
      <div className="studio studio--summary">
        {head}
        <div className="studio__panel studio__full center anim-pop" style={{ position: 'relative' }}>
          {pct >= 60 && <Confetti />}
          <div className="state__icon">{pct >= 60 ? '🏆' : '💪'}</div>
          <h2>{t('qr.score', { a: summary.correct, b: summary.total })}</h2>
          <p className="muted">{t('qr.summary', { c: summary.correct, i: summary.incorrect, p: pct })}</p>
          <button className="btn btn--primary mt" onClick={onExit}>
            {t('common.finish')}
          </button>
        </div>
      </div>
    )
  }

  const word = item.kind === 'word' ? findWord(item.prompt) : undefined
  const done = signed?.target && signed.matched ? signed.matched.length : 0
  return (
    <div className="studio studio--quiz">
      {head}
      <section className="studio__panel studio__word">
        <div className="qprompt">
          <small>{t('qr.signThis', { kind: kindLabel(item.kind).toLowerCase() })}</small>
          {word ? (
            <Pic emoji={word.emoji} hue={word.hue} size="xl" />
          ) : (
            <span className="qprompt__glyph" aria-hidden="true">{item.kind === 'number' ? '🔢' : '🔤'}</span>
          )}
          <h2 className={item.prompt.length > 14 ? 'is-long' : ''}>{item.prompt}</h2>
          {word && <span className="qprompt__id">🇮🇩 {word.indonesian}</span>}
          {item.kind === 'word' && signed && (
            <div className="qprompt__slots" aria-hidden="true">
              {signed.target.replace(/[^A-Z0-9]/g, '').split('').map((u, i) => (
                <span key={i} className={i < done ? 'is-done' : i === done ? 'is-now' : ''}>{u}</span>
              ))}
            </div>
          )}
          <p className="muted qprompt__tip">💡 {t('qr.tip')}</p>
        </div>
      </section>
      <section className="studio__panel studio__sign">
        <SignPad key={item.id} target={item.prompt} kind={item.kind} onComplete={() => record(true)} onProgress={onProgress} />
      </section>
    </div>
  )
}
