import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { DeckWord } from '../api/types'
import { useI18n } from '../store/i18n'
import { useAuth } from '../store/auth'
import { useSignLang } from '../store/signLang'
import { learnedLangs, masteryIn, recordLearned, wordLangs, wordsIn, type DeckTab } from '../services/learnedLang'
import { Loading, ErrorState, EmptyState } from '../components/StateViews'
import { WordPic, Pic } from '../components/Pic'
import { CATEGORIES, categoryName, findWord } from '../data/vocabulary'

function Mastery({ level }: { level: number }) {
  return (
    <div className="mastery" title={`Mastery ${level}/5`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className={'mastery__dot' + (i < level ? ' on' : '')} />
      ))}
    </div>
  )
}

export function Deck() {
  const { t, lang: uiLang } = useI18n()
  const { student } = useAuth()
  const lang = useSignLang()
  const [topic, setTopic] = useState('all')
  const [tab, setTab] = useState<DeckTab>(lang)
  useEffect(() => setTab(lang), [lang])
  const [, refresh] = useState(0)
  const learned = learnedLangs(student?.id ?? '')

  // Words saved before languages were tracked: the learner says which one it was.
  function tag(w: DeckWord, chosen: 'bisindo' | 'asl') {
    if (!student) return
    recordLearned(student.id, w.english, chosen)
    refresh((n) => n + 1)
    // Backends that store languages keep it too; older ones just report a duplicate.
    api.addToDeck({ indonesian: w.indonesian, english: w.english, image: '', lang: chosen }).catch(() => {})
  }
  const [words, setWords] = useState<DeckWord[] | null>(null)
  const [error, setError] = useState('')

  function load() {
    setError('')
    setWords(null)
    api.getDeck().then((r) => setWords(r.words)).catch(() => setError(t('dash.errDeck')))
  }
  useEffect(load, [])

  return (
    <div className="page">
      <div className="page-head page-head--pic">
        <Pic emoji="📚" hue={330} size="lg" />
        <div>
          <div className="eyebrow">{t('deck.eyebrow')}</div>
          <h1>{t('deck.title')}</h1>
          <p>{t('deck.lead')}</p>
        </div>
      </div>

      {error ? (
        <div className="card"><ErrorState message={error} onRetry={load} /></div>
      ) : !words ? (
        <div className="card"><Loading /></div>
      ) : words.length === 0 ? (
        <div className="card">
          <EmptyState icon="🗂️" title={t('deck.emptyTitle')} hint={t('deck.emptyHint')} />
          <div className="center">
            <Link to="/learn/cards" className="btn btn--primary">{t('common.startLearning')}</Link>
          </div>
        </div>
      ) : (
        <>
        <div className="deck-tabs" role="tablist">
          {(['bisindo', 'asl', 'all'] as const).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
              {k === 'all' ? t('deck.all') : k.toUpperCase()} <span>{wordsIn(words, learned, k).length}</span>
            </button>
          ))}
        </div>
        {tab !== 'all' && words.some((w) => wordLangs(w, learned).length === 0) && (
          <div className="alert alert--info deck-untagged">
            <span>{t('deck.untagged', { n: words.filter((w) => wordLangs(w, learned).length === 0).length })}</span>
            <button className="btn btn--ghost btn--sm" onClick={() => setTab('all')}>{t('deck.tagNow')}</button>
          </div>
        )}
        {(() => {
          const inTab = wordsIn(words, learned, tab)
          const topics = CATEGORIES.filter((c) => inTab.some((w) => findWord(w.english)?.category === c.id))
          if (topics.length < 2 && topic === 'all') return null
          return (
            <div className="topic-chips topic-chips--sm" aria-label={t('wb.topics')}>
              <button type="button" aria-pressed={topic === 'all'} onClick={() => setTopic('all')}>🌈 {t('deck.all')}</button>
              {topics.map((c) => (
                <button key={c.id} type="button" aria-pressed={topic === c.id} onClick={() => setTopic(c.id)}
                  style={{ '--h': c.hue } as React.CSSProperties}>
                  <span aria-hidden="true">{c.emoji}</span> {categoryName(c, uiLang)}
                  <small>{inTab.filter((w) => findWord(w.english)?.category === c.id).length}</small>
                </button>
              ))}
            </div>
          )
        })()}
        {wordsIn(words, learned, tab).length === 0 && (
          <div className="card center">
            <div style={{ fontSize: 44 }} aria-hidden="true">🤟</div>
            <div className="card__title">{t('deck.emptyLang', { lang: tab.toUpperCase() })}</div>
            <p className="muted">{t('deck.emptyLangHint')}</p>
            <Link to="/learn/cards" className="btn btn--primary">{t('common.startLearning')}</Link>
          </div>
        )}
        <div className="grid grid--auto">
          {wordsIn(words, learned, tab).filter((w) => topic === 'all' || findWord(w.english)?.category === topic).map((w) => (
            <div className="card deck-card" key={w.id}>
              <WordPic english={w.english} image={w.image} size="fill" className="deck-card__pic" />
              <div className="deck-word__top mt" style={{ marginTop: 12 }}>
                <span className="deck-word__id">{w.indonesian}</span>
                {masteryIn(w, tab) >= 4 && <span className="pill pill--success">{t('deck.mastered')}</span>}
              </div>
              <div className="deck-word__en">{w.english}</div>
              <Mastery level={masteryIn(w, tab)} />
              <div className="deck-langs">
                {wordLangs(w, learned).map((l) => <span key={l} className={'deck-lang deck-lang--' + l}>{l.toUpperCase()}</span>)}
                {wordLangs(w, learned).length === 0 && (
                  <div className="deck-tag">
                    <small>{t('deck.whichLang')}</small>
                    <div>
                      {(['bisindo', 'asl'] as const).map((l) => (
                        <button key={l} type="button" onClick={() => tag(w, l)}>{l.toUpperCase()}</button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        </>
      )}
    </div>
  )
}
