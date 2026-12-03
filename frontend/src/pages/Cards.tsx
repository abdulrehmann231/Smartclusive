import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import type { Card, DeckWord, Fingerspelling } from '../api/types'
import { useI18n } from '../store/i18n'
import { useAuth } from '../store/auth'
import { useSignLang } from '../store/signLang'
import { recordLearned } from '../services/learnedLang'
import { CATEGORIES, categoryName, findCategory, findWord, findWordById, wordsIn, type Category } from '../data/vocabulary'
import type { SignProgress } from '../services/signService'
import { Loading, ErrorState, Alert } from '../components/StateViews'
import { LetterGuide } from '../components/LetterGuide'
import { SignPad } from '../components/SignPad'
import { Confetti } from '../components/Confetti'
import { Steps } from '../components/Steps'
import { Pic } from '../components/Pic'

type Step = 'guess' | 'fingerspell' | 'done'

/** English words in the student's deck (lower case), or null while loading. */
function useLearnedWords(): [Set<string> | null, (english: string) => void] {
  const [learned, setLearned] = useState<Set<string> | null>(null)
  useEffect(() => {
    let alive = true
    api.getDeck()
      .then((r) => alive && setLearned(new Set(r.words.map((w: DeckWord) => w.english.toLowerCase()))))
      .catch(() => alive && setLearned(new Set()))
    return () => { alive = false }
  }, [])
  const add = useCallback((english: string) => setLearned((s) => new Set(s ?? []).add(english.toLowerCase())), [])
  return [learned, add]
}

const learnedIn = (learned: Set<string> | null, c: Category) =>
  learned ? wordsIn(c.id).filter((w) => learned.has(w.english.toLowerCase())).length : 0

export function Cards() {
  const [params] = useSearchParams()
  const cat = params.get('cat')
  return cat ? <CardStudio key={cat} category={cat} word={params.get('word')} /> : <CategoryPicker />
}

// ---------------- Step 0: choose a topic ----------------

function CategoryPicker() {
  const { t, lang } = useI18n()
  const [learned] = useLearnedWords()
  const total = CATEGORIES.reduce((n, c) => n + c.count, 0)
  const learnedTotal = learned ? CATEGORIES.reduce((n, c) => n + learnedIn(learned, c), 0) : 0

  return (
    <div className="page">
      <div className="page-head page-head--pic">
        <Pic emoji="🗂️" hue={265} size="lg" />
        <div>
          <div className="eyebrow">{t('cards.eyebrow')}</div>
          <h1>{t('cat.title')}</h1>
          <p>{t('cat.lead')}</p>
        </div>
      </div>

      <div className="cats">
        {CATEGORIES.map((c, i) => {
          const done = learnedIn(learned, c)
          const peek = wordsIn(c.id).filter((w, j, all) => all.findIndex((x) => x.emoji === w.emoji) === j).slice(0, 6)
          return (
            <Link key={c.id} to={`/learn/cards?cat=${c.id}`} className={`cat-card anim-up d${Math.min(i, 3)}`}
              style={{ '--h': c.hue } as React.CSSProperties}>
              <span className="cat-card__icon" aria-hidden="true">{c.emoji}</span>
              <span className="cat-card__body">
                <b>{categoryName(c, lang)}</b>
                <small>{categoryName(c, lang === 'id' ? 'en' : 'id')}</small>
              </span>
              <span className="cat-card__peek" aria-hidden="true">
                {peek.map((w) => <span key={w.id} title={w.english}>{w.emoji}</span>)}
              </span>
              <span className="cat-card__foot">
                <span className="cat-card__bar"><i style={{ width: `${(done / c.count) * 100}%` }} /></span>
                <small>{t('cat.progress', { a: done, b: c.count })}</small>
              </span>
              <span className="cat-card__go">{done ? t('cat.continue') : t('common.start')} →</span>
            </Link>
          )
        })}
        <Link to="/learn/cards?cat=all" className="cat-card cat-card--all" style={{ '--h': 280 } as React.CSSProperties}>
          <span className="cat-card__icon" aria-hidden="true">🎲</span>
          <span className="cat-card__body">
            <b>{t('cat.mixed')}</b>
            <small>{t('cat.mixedSub')}</small>
          </span>
          <span className="cat-card__foot">
            <span className="cat-card__bar"><i style={{ width: `${(learnedTotal / total) * 100}%` }} /></span>
            <small>{t('cat.progress', { a: learnedTotal, b: total })}</small>
          </span>
          <span className="cat-card__go">{t('common.start')} →</span>
        </Link>
      </div>

      <div className="cat-bank">
        <span aria-hidden="true">📖</span>
        <div>
          <b>{t('cat.bankTitle')}</b>
          <small>{t('cat.bankSub', { n: total })}</small>
        </div>
        <Link to="/words" className="btn btn--ghost">{t('cat.bankCta')} →</Link>
      </div>
    </div>
  )
}

// ---------------- Steps 1–3: guess, sign, done — on one screen ----------------

function CardStudio({ category, word }: { category: string; word: string | null }) {
  const { t, lang: uiLang } = useI18n()
  const { student } = useAuth()
  const lang = useSignLang()
  const [, setParams] = useSearchParams()
  const cat = findCategory(category)
  const [learned, addLearned] = useLearnedWords()
  const [card, setCard] = useState<Card | null>(null)
  const [error, setError] = useState('')
  const [wrongIds, setWrongIds] = useState<Set<string>>(new Set())
  const [correctId, setCorrectId] = useState<string | null>(null)
  const [fs, setFs] = useState<Fingerspelling | null>(null)
  const [step, setStep] = useState<Step>('guess')
  const [deckMsg, setDeckMsg] = useState('')
  const [signed, setSigned] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const busy = useRef(false)
  const firstWord = useRef(word)

  const loadCard = useCallback((pick?: string | null) => {
    setError('')
    setCard(null)
    setWrongIds(new Set())
    setCorrectId(null)
    setFs(null)
    setStep('guess')
    setDeckMsg('')
    setSigned(0)
    api.nextCard({ category, word: pick ?? undefined }).then(setCard).catch(() => setError(t('cards.errLoad')))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category])

  useEffect(() => { loadCard(firstWord.current) }, [loadCard])

  function nextWord() {
    if (word) setParams({ cat: category }, { replace: true }) // leave the word chosen in the word bank
    loadCard()
  }

  const onGuess = useCallback(async (optionId: string) => {
    if (!card || step !== 'guess' || busy.current || wrongIds.has(optionId) || correctId) return
    busy.current = true
    try {
      const res = await api.guess(card.indonesian, optionId, card.wordId)
      if (res.correct) {
        setCorrectId(optionId)
        setFs(res.fingerspelling ?? null)
        // Let the green "correct" tile show before moving on to signing.
        setTimeout(() => setStep('fingerspell'), 700)
      } else {
        setWrongIds((s) => new Set(s).add(optionId))
      }
    } catch {
      setError(t('cards.errLoad'))
    } finally {
      busy.current = false
    }
  }, [card, step, wrongIds, correctId, t])

  // Keys 1–4 or A–D pick an option.
  useEffect(() => {
    if (step !== 'guess' || !card) return
    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement)?.closest?.('input, textarea')) return
      const i = '1234'.indexOf(e.key) >= 0 ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase())
      if (i >= 0 && card?.options[i]) onGuess(card.options[i].id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step, card, onGuess])

  async function onSigned() {
    if (!card || !correctId) return
    const opt = card.options.find((o) => o.id === correctId)!
    const displayWord = `${card.indonesian} (${opt.english})`
    try {
      const res = await api.addToDeck({ indonesian: card.indonesian, english: opt.english, image: opt.image, lang })
      const isNewHere = student ? recordLearned(student.id, opt.english, lang) : !res.duplicate
      const isNew = res.signAdded ?? isNewHere
      addLearned(opt.english)
      setDeckMsg(isNew ? t('cards.addedDeck', { word: displayWord, lang: lang.toUpperCase() }) : t('cards.duplicate', { lang: lang.toUpperCase() }))
    } catch {
      setDeckMsg(t('cards.errSave'))
    }
    setStep('done')
  }

  function practiceAgain() {
    setSigned(0)
    setAttempt((n) => n + 1)
    setStep('fingerspell')
  }

  const onProgress = useCallback((p: SignProgress) => setSigned(p.matched.length), [])

  const answer = card?.options.find((o) => o.id === correctId)
  // The picture of the asked word, next to the Indonesian word.
  const cardWord = findWordById(card?.wordId)
  const askPic = card?.emoji ? { emoji: card.emoji, hue: card.hue ?? cardWord?.hue ?? 265 }
    : cardWord ? { emoji: cardWord.emoji, hue: cardWord.hue } : null
  const answerWord = answer ? findWord(answer.english) : undefined
  const catOfCard = findCategory(card?.category) ?? cat
  const progress = useMemo(() => {
    if (!cat) return null
    return { done: learnedIn(learned, cat), total: cat.count }
  }, [learned, cat])
  const stepIndex = step === 'guess' ? 0 : step === 'fingerspell' ? 1 : 2

  if (category !== 'all' && !cat) {
    return (
      <div className="page page--mid">
        <div className="card"><ErrorState message={t('cat.unknown')} /></div>
        <div className="center mt"><Link to="/learn/cards" className="btn btn--primary">{t('cat.back')}</Link></div>
      </div>
    )
  }

  return (
    <div className="page studio-page">
      <div className={'studio studio--' + step}>
        <header className="studio__bar">
          <Link to="/learn/cards" className="studio__back" aria-label={t('cat.back')} title={t('cat.back')}>←</Link>
          <span className="studio__cat" style={{ '--h': cat?.hue ?? 280 } as React.CSSProperties}>
            <span aria-hidden="true">{cat?.emoji ?? '🎲'}</span>
            <b>{cat ? categoryName(cat, uiLang) : t('cat.mixed')}</b>
            {progress && <small>{t('cat.progress', { a: progress.done, b: progress.total })}</small>}
          </span>
          <Steps labels={[t('cards.step1'), t('cards.step2'), t('cards.step3')]} current={stepIndex} />
          {step !== 'done' && card && (
            <button className="btn btn--ghost btn--sm studio__skip" onClick={nextWord}>
              {t('cards.otherWord')} ⏭
            </button>
          )}
        </header>

        {error ? (
          <div className="studio__panel studio__full"><ErrorState message={error} onRetry={() => loadCard()} /></div>
        ) : !card ? (
          <div className="studio__panel studio__full"><Loading /></div>
        ) : (
          <>
            {/* ---- Left: the word, its options, then its hand shapes ---- */}
            <section className="studio__panel studio__word" aria-label={t('cards.wordPanel')}>
              {step === 'guess' ? (
                <>
                  <div className="ask" style={{ '--h': catOfCard?.hue ?? 280 } as React.CSSProperties}>
                    {askPic && <Pic emoji={askPic.emoji} hue={askPic.hue} size="lg" className="ask__pic" />}
                    <div className="ask__text">
                      <div className="ask__sub">🇮🇩 {t('cards.prompt')}</div>
                      <h2 className={card.indonesian.length > 22 ? 'is-long' : ''}>{card.indonesian}</h2>
                    </div>
                  </div>
                  <div className="ask__hint">
                    {wrongIds.size > 0 && !correctId ? <span className="ask__retry">{t('cards.tryAgain')}</span> : t('cards.englishOptions')}
                  </div>
                  <div className="choices">
                    {card.options.map((o, i) => {
                      const w = findWord(o.english)
                      const isWrong = wrongIds.has(o.id)
                      const isCorrect = correctId === o.id
                      return (
                        <button
                          key={o.id}
                          className={'choice' + (isCorrect ? ' is-correct' : '') + (isWrong ? ' is-wrong' : '')}
                          onClick={() => onGuess(o.id)}
                          disabled={isWrong || !!correctId}
                          aria-keyshortcuts={String(i + 1)}
                        >
                          <span className={'choice__key choice__key--' + i} aria-hidden="true">{'ABCD'[i]}</span>
                          {isCorrect && <span className="choice__mark" aria-hidden="true">✅</span>}
                          {isWrong && <span className="choice__mark" aria-hidden="true">❌</span>}
                          {o.emoji || w ? (
                            <Pic emoji={o.emoji ?? w!.emoji} hue={w?.hue ?? 265} size="fill" className="choice__pic" />
                          ) : (
                            <img className="choice__pic pic pic--fill pic--img" src={o.image} alt="" />
                          )}
                          <span className={'choice__label' + (o.english.length > 18 ? ' is-long' : '')}>{o.english}</span>
                        </button>
                      )
                    })}
                  </div>
                </>
              ) : (
                <>
                  <div className="learned">
                    <Pic emoji={answer?.emoji ?? answerWord?.emoji ?? '📝'} hue={answerWord?.hue ?? 265} size="lg" />
                    <div className="learned__text">
                      <small>🇮🇩 {card.indonesian}</small>
                      <b className={(answer?.english.length ?? 0) > 20 ? 'is-long' : ''}>{answer?.english}</b>
                      <span className="learned__ok">✅ {t(step === 'done' ? 'cards.signedIt' : 'cards.correct')}</span>
                    </div>
                  </div>
                  {fs && <LetterGuide fs={fs} done={step === 'done' ? fs.letters.length : signed} />}
                </>
              )}
            </section>

            {/* ---- Right: where the student signs ---- */}
            <section className="studio__panel studio__sign" aria-label={t('cards.signPanel')}>
              {step === 'guess' && (
                <div className="sign-wait">
                  <div className="sign-wait__art" aria-hidden="true">
                    <span>🤔</span><i>→</i><span>👆</span><i>→</i><span>🤟</span>
                  </div>
                  <h3>{t('cards.waitTitle')}</h3>
                  <ol>
                    <li><b>1</b>{t('cards.wait1')}</li>
                    <li><b>2</b>{t('cards.wait2', { lang: lang.toUpperCase() })}</li>
                    <li><b>3</b>{t('cards.wait3')}</li>
                  </ol>
                  <p className="muted">⌨️ {t('cards.keys')}</p>
                </div>
              )}
              {step === 'fingerspell' && fs && (
                <SignPad key={attempt} target={fs.word} kind="word" onComplete={onSigned} onProgress={onProgress} />
              )}
              {step === 'fingerspell' && !fs && <Alert kind="error">{t('cards.errLoad')}</Alert>}
              {step === 'done' && (
                <div className="sign-done anim-pop">
                  <Confetti />
                  <div className="sign-done__icon" aria-hidden="true">🎉</div>
                  <h3>{t('cards.doneTitle')}</h3>
                  <Alert kind="success">{deckMsg}</Alert>
                  <div className="row sign-done__actions">
                    <button className="btn btn--accent" onClick={practiceAgain}>🔁 {t('cards.practiceAgain')}</button>
                    <button className="btn btn--primary" onClick={nextWord}>{t('cards.learnMore')} →</button>
                  </div>
                  <Link to="/learn/cards" className="sign-done__topics">🗂️ {t('cat.back')}</Link>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  )
}
