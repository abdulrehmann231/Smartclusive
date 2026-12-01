import { useState } from 'react'
import { useI18n } from '../store/i18n'
import { searchWords } from '../services/classroomWords'

// No emoji exists for these objects.
const DRAWN: Record<string, React.ReactNode> = {
  eraser: <><rect x="3" y="9" width="11" height="9" rx="2" fill="#f48fb1" /><rect x="11" y="9" width="10" height="9" rx="2" fill="#3b82f6" /></>,
  desk: <><rect x="2" y="7" width="20" height="4" rx="1" fill="#b7793f" /><path d="M5 11v9M19 11v9" stroke="#8a5a2b" strokeWidth="2.5" /></>,
  bottle: <><rect x="10" y="2" width="4" height="4" rx="1" fill="#3b82f6" /><path d="M10 6h4v2l2 3v9a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-9l2-3z" fill="#7cc4f5" /></>,
}

export function ObjectPicker({ onPick, suggestions = [] }: { onPick: (english: string) => void; suggestions?: string[] }) {
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const words = searchWords(query)
  const suggested = searchWords('').filter((w) => suggestions.includes(w.english))
    .sort((a, b) => suggestions.indexOf(a.english) - suggestions.indexOf(b.english))
  const item = (w: (typeof words)[number]) => (
    <button type="button" key={w.english} className="pick__item" onClick={() => onPick(w.english)}>
      {DRAWN[w.english] ? <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">{DRAWN[w.english]}</svg>
        : <span aria-hidden="true">{w.emoji}</span>}
      {w.indonesian}
    </button>
  )
  return (
    <div className="pick">
      {suggested.length > 0 && (
        <div className="pick__suggest">
          <div className="card__title">{t('cap.suggest')}</div>
          <div>{suggested.map(item)}</div>
        </div>
      )}
      <div className="card__title">{t('cap.pickTitle')}</div>
      <input className="input" type="search" value={query} onChange={(e) => setQuery(e.target.value)}
        placeholder={t('cap.search')} aria-label={t('cap.search')} />
      <div className="pick__grid">
        {words.map(item)}
      </div>
      {words.length === 0 && <p className="muted">{t('cap.noMatch')}</p>}
    </div>
  )
}
