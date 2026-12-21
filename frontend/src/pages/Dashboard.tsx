import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { DeckWord } from '../api/types'
import { useAuth } from '../store/auth'
import { useI18n } from '../store/i18n'
import { useSignLang } from '../store/signLang'
import { Loading, ErrorState } from '../components/StateViews'
import { SignyGreeter } from '../components/SignyGreeter'
import { WordPic } from '../components/Pic'
import { CATEGORIES, categoryName, wordsIn } from '../data/vocabulary'

const QUIZ_UNLOCK = 3
const MASTERED_AT = 4
const XP_PER_LEVEL = 200

// Consecutive days (ending today or yesterday) on which at least one word was learned.
export function realStreak(words: DeckWord[], now = new Date()): number {
  const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
  const days = new Set(
    words.map((w) => new Date(w.learnedAt)).filter((d) => !Number.isNaN(d.getTime())).map(dayKey),
  )
  const cursor = new Date(now)
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1)
  let n = 0
  while (days.has(dayKey(cursor))) {
    n++
    cursor.setDate(cursor.getDate() - 1)
  }
  return n
}

interface NextStep {
  to: string
  icon: string
  title: string
  sub: string
  progress?: number
  cta: string
}

export function Dashboard() {
  const { student } = useAuth()
  const { t, lang: uiLang } = useI18n()
  const lang = useSignLang()
  const [deck, setDeck] = useState<DeckWord[] | null>(null)
  const [error, setError] = useState('')

  function load() {
    setError('')
    setDeck(null)
    api.getDeck().then((r) => setDeck(r.words)).catch(() => setError(t('dash.errDeck')))
  }
  useEffect(load, [])

  const words = deck ?? []
  const learned = words.length
  const mastered = words.filter((w) => w.mastery >= MASTERED_AT).length
  const toReview = learned - mastered
  const xp = learned * 40 + mastered * 60
  const level = Math.floor(xp / XP_PER_LEVEL) + 1
  const xpInLevel = xp % XP_PER_LEVEL
  const streak = realStreak(words)
  const firstName = (student?.name ?? '').trim().split(/\s+/)[0]

  // One clear thing to do next, instead of a menu of equal options.
  let next: NextStep
  if (learned < QUIZ_UNLOCK) {
    next = {
      to: '/learn/cards', icon: '🃏',
      title: t('dash.nextLearnTitle'),
      sub: t('dash.nextLearnSub', { n: QUIZ_UNLOCK - learned }),
      progress: learned / QUIZ_UNLOCK,
      cta: t('dash.nextLearnCta'),
    }
  } else if (toReview > 0) {
    next = {
      to: '/quiz', icon: '🎯',
      title: t('dash.nextReviewTitle'),
      sub: t('dash.nextReviewSub', { n: toReview }),
      progress: mastered / learned,
      cta: t('dash.nextReviewCta'),
    }
  } else {
    next = {
      to: '/learn/cards', icon: '🌟',
      title: t('dash.nextMoreTitle'),
      sub: t('dash.nextMoreSub', { n: mastered }),
      cta: t('dash.nextLearnCta'),
    }
  }

  const recent = [...words]
    .sort((a, b) => new Date(b.learnedAt).getTime() - new Date(a.learnedAt).getTime())
    .slice(0, 6)

  const quizOpen = learned >= QUIZ_UNLOCK
  const activities = [
    { to: '/learn/cards', icon: '🃏', tone: 'violet', title: t('feat.cards.title'), sub: t('dash.actCards') },
    { to: '/learn/capture', icon: '📷', tone: 'blue', title: t('feat.camera.title'), sub: t('dash.actCamera') },
    { to: '/quiz', icon: quizOpen ? '🎯' : '🔒', tone: 'amber', title: t('feat.quiz.title'), locked: !quizOpen,
      sub: quizOpen ? t('dash.actQuiz') : t('dash.actQuizLocked', { n: QUIZ_UNLOCK - learned }) },
    { to: '/videos', icon: '🎬', tone: 'pink', title: t('feat.videos.title'), sub: t('dash.actVideo') },
  ]

  return (
    <div className="page dash">
      {error ? (
        <div className="card"><ErrorState message={error} onRetry={load} /></div>
      ) : !deck ? (
        <div className="card"><Loading /></div>
      ) : (
        <>
          <section className="dhero anim-up">
            <div className="dhero__text">
              <div className="dhero__hi">{t('dash.hi', { name: firstName })}</div>
              <h1>{t('nav.hook')}</h1>
              <p className="dhero__tag">{t('nav.tag', { sign: t(`sign.${lang}`) })}</p>
              <Link to={next.to} className="dhero__next">
                <span className="dhero__icon" aria-hidden="true">{next.icon}</span>
                <span className="dhero__body">
                  <b>{next.title}</b>
                  <span>{next.sub}</span>
                  {next.progress !== undefined && (
                    <span className="dhero__bar"><i style={{ width: `${Math.round(next.progress * 100)}%` }} /></span>
                  )}
                </span>
                <span className="btn btn--accent">{next.cta} →</span>
              </Link>
            </div>
            <div className="dhero__art" aria-hidden="true">
              {['A', 'B', 'C'].map((l, i) => <span key={l} className={`dhero__tile dhero__tile--${i}`}>{l}</span>)}
            </div>
          </section>

          <div className="dstats anim-up d1">
            <div className="dstat" title={t('dash.streakHint')}>
              <span aria-hidden="true">🔥</span><div><b>{streak}</b><small>{t('dash.streakUnit')}</small></div>
            </div>
            <div className="dstat">
              <span aria-hidden="true">📚</span><div><b>{learned}</b><small>{t('dash.statLearned')}</small></div>
            </div>
            <div className="dstat">
              <span aria-hidden="true">🏅</span><div><b>{mastered}</b><small>{t('dash.statMastered')}</small></div>
            </div>
            <div className="dstat dstat--level">
              <span aria-hidden="true">⭐</span>
              <div>
                <b>{t('dash.level', { n: level })}</b>
                <div className="mini-bar"><span style={{ width: `${(xpInLevel / XP_PER_LEVEL) * 100}%` }} /></div>
                <small>{xpInLevel} / {XP_PER_LEVEL} XP</small>
              </div>
            </div>
          </div>

          <section className="anim-up d2">
            <h2 className="dash-section-head">{t('dash.chooseActivity')}</h2>
            <div className="dacts">
              {activities.map((a) => {
                const inner = (
                  <>
                    <span className="dact__icon" aria-hidden="true">{a.icon}</span>
                    <b>{a.title}</b>
                    <small>{a.sub}</small>
                  </>
                )
                return a.locked
                  ? <div key={a.to} className={`dact dact--${a.tone} is-locked`} aria-disabled="true">{inner}</div>
                  : <Link key={a.to} to={a.to} className={`dact dact--${a.tone}`}>{inner}</Link>
              })}
            </div>
          </section>

          <section className="anim-up d2">
            <div className="row row--between dash-section-head">
              <h2>{t('dash.topics')}</h2>
              <Link to="/words">📖 {t('dash.wordBank')} →</Link>
            </div>
            <div className="dtopics">
              {CATEGORIES.map((c) => {
                const known = new Set(words.map((w) => w.english.toLowerCase()))
                const done = wordsIn(c.id).filter((w) => known.has(w.english.toLowerCase())).length
                return (
                  <Link key={c.id} to={`/learn/cards?cat=${c.id}`} className="dtopic" style={{ '--h': c.hue } as React.CSSProperties}>
                    <span className="dtopic__icon" aria-hidden="true">{c.emoji}</span>
                    <b>{categoryName(c, uiLang)}</b>
                    <span className="cat-card__bar"><i style={{ width: `${(done / c.count) * 100}%` }} /></span>
                    <small>{t('cat.progress', { a: done, b: c.count })}</small>
                  </Link>
                )
              })}
            </div>
          </section>

          <section className="anim-up d3">
            <div className="row row--between dash-section-head">
              <h2>{recent.length ? t('dash.recentWords') : t('dash.howTitle')}</h2>
              {recent.length > 0 && <Link to="/deck">{t('dash.seeAll')} →</Link>}
            </div>
            {recent.length === 0 ? (
              <ol className="dhow">
                {[['🤔', 'dash.how1'], ['🤟', 'dash.how2'], ['🏆', 'dash.how3']].map(([icon, key], i) => (
                  <li key={key}><span aria-hidden="true">{icon}</span><div><small>{i + 1}</small>{t(key)}</div></li>
                ))}
              </ol>
            ) : (
              <div className="word-strip">
                {recent.map((w) => (
                  <Link to="/deck" className="word-tile" key={w.id}>
                    <WordPic english={w.english} image={w.image} size="fill" className="word-tile__pic" />
                    <div className="word-tile__id">{w.indonesian}</div>
                    <div className="word-tile__en">{w.english}</div>
                    <div className="mastery" title={`${w.mastery}/5`}>
                      {Array.from({ length: 5 }, (_, i) => (
                        <span key={i} className={'mastery__dot' + (i < w.mastery ? ' on' : '')} />
                      ))}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </>
      )}
      {firstName && <SignyGreeter name={firstName} />}
    </div>
  )
}
