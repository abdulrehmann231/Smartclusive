import { useCallback, useEffect, useState } from 'react'
import { api } from '../api/client'
import type { Card, Fingerspelling } from '../api/types'
import { useI18n } from '../store/i18n'
import { useAuth } from '../store/auth'
import { useSignLang } from '../store/signLang'
import { recordLearned } from '../services/learnedLang'
import { Loading, ErrorState, Alert } from '../components/StateViews'
import { FingerspellReference } from '../components/FingerspellReference'
import { SignPad } from '../components/SignPad'
import { Confetti } from '../components/Confetti'
import { Steps } from '../components/Steps'

type Step = 'guess' | 'fingerspell' | 'done'

export function Cards() {
  const { t } = useI18n()
  const { student } = useAuth()
  const lang = useSignLang()
  const [card, setCard] = useState<Card | null>(null)
  const [error, setError] = useState('')
  const [revealed, setRevealed] = useState<Record<string, string>>({}) // optionId -> image
  const [wrongIds, setWrongIds] = useState<Set<string>>(new Set())
  const [correctId, setCorrectId] = useState<string | null>(null)
  const [fs, setFs] = useState<Fingerspelling | null>(null)
  const [step, setStep] = useState<Step>('guess')
  const [deckMsg, setDeckMsg] = useState('')

  const loadCard = useCallback(() => {
    setError('')
    setCard(null)
    setRevealed({})
    setWrongIds(new Set())
    setCorrectId(null)
    setFs(null)
    setStep('guess')
    setDeckMsg('')
    api.nextCard().then(setCard).catch(() => setError(t('cards.errLoad')))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(loadCard, [loadCard])

  async function onGuess(optionId: string) {
    if (!card || revealed[optionId] || step !== 'guess') return
    const res = await api.guess(card.indonesian, optionId)
    setRevealed((r) => ({ ...r, [optionId]: res.revealedImage }))
    if (res.correct) {
      setCorrectId(optionId)
      setFs(res.fingerspelling ?? null)
      // Let the green "correct" card show/flip before advancing to fingerspelling.
      setTimeout(() => setStep('fingerspell'), 900)
    } else {
      setWrongIds((s) => new Set(s).add(optionId))
    }
  }

  async function onSigned() {
    if (!card || !correctId) return
    const opt = card.options.find((o) => o.id === correctId)!
    const displayWord = `${card.indonesian} (${opt.english})`
    const res = await api.addToDeck({ indonesian: card.indonesian, english: opt.english, image: opt.image, lang })
    const isNewHere = student ? recordLearned(student.id, opt.english, lang) : !res.duplicate
    const isNew = res.signAdded ?? isNewHere
    setDeckMsg(isNew ? t('cards.addedDeck', { word: displayWord, lang: lang.toUpperCase() }) : t('cards.duplicate', { lang: lang.toUpperCase() }))
    setStep('done')
  }

  function practiceAgain() {
    setStep('fingerspell')
  }

  return (
    <div className={'page ' + (step === 'fingerspell' ? 'page--split' : 'page--mid')}>
      <div className="page-head">
        <h1>{t('cards.title')}</h1>
      </div>

      {error ? (
        <div className="card"><ErrorState message={error} onRetry={loadCard} /></div>
      ) : !card ? (
        <div className="card"><Loading /></div>
      ) : (
        <div className="card card--pad-lg">
          <Steps labels={[t('cards.step1'), t('cards.step2'), t('cards.step3')]} current={step === 'guess' ? 0 : step === 'fingerspell' ? 1 : 2} />
          <div className="center sign-hide word-ask">
            <div className="card__sub">{t('cards.prompt')}</div>
            <h2>{card.indonesian}</h2>
          </div>

          {step === 'guess' && (
            <>
              {wrongIds.size > 0 && <Alert kind="info">{t('cards.tryAgain')}</Alert>}
              <div className="options">
                {card.options.map((o, i) => {
                  const img = revealed[o.id]
                  const isWrong = wrongIds.has(o.id)
                  const isCorrect = correctId === o.id
                  return (
                    <button
                      key={o.id}
                      className={
                        'tile' +
                        (img ? ' tile--revealed' : '') +
                        (isCorrect ? ' tile--correct' : '') +
                        (isWrong ? ' tile--wrong' : '')
                      }
                      onClick={() => onGuess(o.id)}
                      disabled={!!img}
                    >
                      {img ? (
                        <span className="tile__pic">
                          <span className="tile__mark">{isCorrect ? '✅' : '❌'}</span>
                          <img src={img} alt={o.english} />
                          <span className="tile__caption">{o.english}</span>
                        </span>
                      ) : (
                        <>
                          <span className={'tile__key tile__key--' + i} aria-hidden="true">{'ABCD'[i] ?? ''}</span>
                          <span>{o.english}</span>
                        </>
                      )}
                    </button>
                  )
                })}
              </div>
            </>
          )}

          {step === 'fingerspell' && fs && (
            <>
              <div className="sign-head">
                <h2>{card.indonesian}</h2>
                <Alert kind="success">{t('cards.correct')}</Alert>
              </div>
              <div className="fs-split">
                <FingerspellReference fs={fs} />
                <SignPad target={fs.word} kind="word" onComplete={onSigned} />
              </div>
            </>
          )}

          {step === 'done' && (
            <div className="center anim-pop" style={{ position: 'relative' }}>
              <Confetti />
              <div className="state__icon">🎉</div>
              <Alert kind="success">{deckMsg}</Alert>
              <div className="row mt">
                <button className="btn btn--accent" onClick={practiceAgain}>
                  {t('cards.practiceAgain')}
                </button>
                <button className="btn btn--primary" onClick={loadCard}>
                  {t('cards.learnMore')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
