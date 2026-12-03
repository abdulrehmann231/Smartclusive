import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import { useI18n } from '../store/i18n'
import { CATEGORIES, WORDS, categoryName, findCategory } from '../data/vocabulary'
import { Pic } from '../components/Pic'

// Every word of the app, by topic, with its picture. A word opens its card.
export function WordBank() {
  const { t, lang } = useI18n()
  const [params, setParams] = useSearchParams()
  const cat = findCategory(params.get('cat'))?.id ?? 'all'
  const [query, setQuery] = useState('')
  const [learned, setLearned] = useState<Set<string>>(new Set())

  useEffect(() => {
    api.getDeck().then((r) => setLearned(new Set(r.words.map((w) => w.english.toLowerCase())))).catch(() => {})
  }, [])

  const q = query.trim().toLowerCase()
  const groups = useMemo(() => {
    const match = (w: (typeof WORDS)[number]) =>
      !q || w.english.toLowerCase().includes(q) || w.indonesian.toLowerCase().includes(q)
    return CATEGORIES
      .filter((c) => cat === 'all' || c.id === cat)
      .map((c) => ({ c, words: WORDS.filter((w) => w.category === c.id && match(w)) }))
      .filter((g) => g.words.length > 0)
  }, [cat, q])
  const shown = groups.reduce((n, g) => n + g.words.length, 0)

  function pick(id: string) {
    setParams(id === 'all' ? {} : { cat: id }, { replace: true })
  }

  return (
    <div className="page wbank">
      <div className="page-head page-head--pic">
        <Pic emoji="📖" hue={200} size="lg" />
        <div>
          <div className="eyebrow">{t('wb.eyebrow')}</div>
          <h1>{t('wb.title')}</h1>
          <p>{t('wb.lead', { n: WORDS.length })}</p>
        </div>
      </div>

      <div className="wbank__tools">
        <div className="topic-chips" role="tablist" aria-label={t('wb.topics')}>
          <button type="button" role="tab" aria-selected={cat === 'all'} onClick={() => pick('all')}>
            <span aria-hidden="true">🌈</span> {t('deck.all')} <small>{WORDS.length}</small>
          </button>
          {CATEGORIES.map((c) => (
            <button key={c.id} type="button" role="tab" aria-selected={cat === c.id} onClick={() => pick(c.id)}
              style={{ '--h': c.hue } as React.CSSProperties}>
              <span aria-hidden="true">{c.emoji}</span> {categoryName(c, lang)} <small>{c.count}</small>
            </button>
          ))}
        </div>
        <label className="wbank__search">
          <span aria-hidden="true">🔍</span>
          <input className="input" type="search" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder={t('wb.search')} aria-label={t('wb.search')} />
        </label>
      </div>

      {shown === 0 && (
        <div className="card center">
          <div style={{ fontSize: 44 }} aria-hidden="true">🔎</div>
          <div className="card__title">{t('wb.none', { q: query })}</div>
        </div>
      )}

      {groups.map(({ c, words }) => {
        const done = words.filter((w) => learned.has(w.english.toLowerCase())).length
        return (
          <section key={c.id} className="wbank__group">
            <div className="wbank__head" style={{ '--h': c.hue } as React.CSSProperties}>
              <span aria-hidden="true">{c.emoji}</span>
              <h2>{categoryName(c, lang)}</h2>
              <small>{t('cat.progress', { a: done, b: words.length })}</small>
              <Link to={`/learn/cards?cat=${c.id}`} className="btn btn--primary btn--sm">{t('wb.practice')} →</Link>
            </div>
            <div className="wbank__grid">
              {words.map((w) => {
                const isLearned = learned.has(w.english.toLowerCase())
                return (
                  <Link key={w.id} to={`/learn/cards?cat=${c.id}&word=${encodeURIComponent(w.english)}`}
                    className={'wcard' + (isLearned ? ' is-learned' : '')} title={t('wb.learnThis')}>
                    <Pic emoji={w.emoji} hue={w.hue} size="md" />
                    <span className="wcard__text">
                      <b>{w.english}</b>
                      <small>{w.indonesian}</small>
                    </span>
                    {isLearned && <span className="wcard__check" title={t('wb.learned')}>✓</span>}
                  </Link>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}
