import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { DeckWord } from '../api/types'
import { useAuth } from '../store/auth'
import { useI18n } from '../store/i18n'
import { Loading, ErrorState } from '../components/StateViews'
import { Mascot } from '../components/Mascot'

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
  const { t } = useI18n()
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

  return (
    <div className="page dash">
      <div className="dash-hello anim-up">
        <Mascot size={56} wave />
        <div>
          <h1>{t('dash.hi', { name: firstName })}</h1>
          <p className="dash-hook">{t('nav.hook')}</p>
          <p className="dash-tag">{t('nav.tag')}</p>
          <p className="muted">{t('dash.leadShort')}</p>
        </div>
      </div>

      {error ? (
        <div className="card mt"><ErrorState message={error} onRetry={load} /></div>
      ) : !deck ? (
        <div className="card mt"><Loading /></div>
      ) : (
        <>
          {/* 1. The one next step */}
          <Link to={next.to} className="next-card anim-up d1">
            <div className="next-card__icon" aria-hidden="true">{next.icon}</div>
            <div className="next-card__body">
              <div className="next-card__eyebrow">{t('dash.nextEyebrow')}</div>
              <div className="next-card__title">{next.title}</div>
              <div className="next-card__sub">{next.sub}</div>
              {next.progress !== undefined && (
                <div className="next-card__bar"><span style={{ width: `${Math.round(next.progress * 100)}%` }} /></div>
              )}
            </div>
            <span className="btn btn--accent next-card__cta">{next.cta} →</span>
          </Link>

          {/* 2. Compact stats row */}
          <div className="stat-row anim-up d2">
            <div className="stat-chip" title={t('dash.streakHint')}>
              <span className="stat-chip__ico" aria-hidden="true">🔥</span>
              <b>{streak}</b> {t('dash.streakUnit')}
            </div>
            <div className="stat-chip">
              <span className="stat-chip__ico" aria-hidden="true">📚</span>
              <b>{learned}</b> {t('dash.wordsUnit')}
              {mastered > 0 && <span className="muted"> · {t('dash.masteredN', { n: mastered })}</span>}
            </div>
            <div className="stat-chip stat-chip--grow">
              <span className="stat-chip__ico" aria-hidden="true">⭐</span>
              <b>{t('dash.level', { n: level })}</b>
              <div className="mini-bar" title={`${xpInLevel} / ${XP_PER_LEVEL} XP`}>
                <span style={{ width: `${(xpInLevel / XP_PER_LEVEL) * 100}%` }} />
              </div>
              <span className="muted">{XP_PER_LEVEL - xpInLevel} XP</span>
            </div>
          </div>

          {/* 3. Recent words, as pictures */}
          <section className="anim-up d3">
            <div className="row row--between dash-section-head">
              <h2>{t('dash.recentWords')}</h2>
              {learned > 0 && <Link to="/deck">{t('dash.seeAll')} →</Link>}
            </div>
            {recent.length === 0 ? (
              <div className="card center muted">{t('dash.emptyDeck')}</div>
            ) : (
              <div className="word-strip">
                {recent.map((w) => (
                  <Link to="/deck" className="word-tile" key={w.id}>
                    <img src={w.image} alt={w.english} />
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

          {/* 4. Other activities, secondary */}
          <section className="anim-up d3">
            <h2 className="dash-section-head">{t('dash.moreActivities')}</h2>
            <div className="mini-links">
              <Link to="/learn/capture" className="mini-link"><span aria-hidden="true">📷</span>{t('feat.camera.title')}</Link>
              <Link to="/videos" className="mini-link"><span aria-hidden="true">🎬</span>{t('feat.videos.title')}</Link>
              {learned >= QUIZ_UNLOCK
                ? <Link to="/quiz" className="mini-link"><span aria-hidden="true">🎯</span>{t('feat.quiz.title')}</Link>
                : <span className="mini-link is-locked" title={t('dash.statToQuizDesc')}><span aria-hidden="true">🔒</span>{t('feat.quiz.title')}</span>}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
