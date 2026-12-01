import type { DeckWord } from '../api/types'
import type { SignLang } from '../store/signLang'

// Remembered on this device, and merged with `signs` from backends that store them.
type Learned = Record<string, SignLang[]>
const key = (studentId: string) => `sc.learned.${studentId}`
const norm = (english: string) => english.trim().toLowerCase()

export function learnedLangs(studentId: string): Learned {
  try {
    const value = JSON.parse(localStorage.getItem(key(studentId)) ?? '{}')
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch { return {} }
}

/** Returns true when the word is new in this sign language. */
export function recordLearned(studentId: string, english: string, lang: SignLang): boolean {
  const all = learnedLangs(studentId)
  const langs = Array.isArray(all[norm(english)]) ? all[norm(english)] : []
  if (langs.includes(lang)) return false
  all[norm(english)] = [...langs, lang]
  try { localStorage.setItem(key(studentId), JSON.stringify(all)) } catch { /* not remembered on this device */ }
  return true
}

export function langsOf(learned: Learned, english: string): SignLang[] {
  const langs = learned[norm(english)]
  return Array.isArray(langs) ? langs : []
}

/** Languages of a deck word, from the server and from this device. */
export function wordLangs(word: DeckWord, learned: Learned): SignLang[] {
  const langs = new Set([...(word.signs ?? []).map(s => s.lang), ...langsOf(learned, word.english)])
  return (['bisindo', 'asl'] as const).filter(l => langs.has(l))
}

/** Mastery in one language when the server tracks it, otherwise the shared value. */
export function masteryIn(word: DeckWord, tab: DeckTab): number {
  return word.signs?.find(s => s.lang === tab)?.mastery ?? word.mastery
}

export type DeckTab = SignLang | 'all'

export function wordsIn(words: DeckWord[], learned: Learned, tab: DeckTab) {
  return tab === 'all' ? words : words.filter(w => wordLangs(w, learned).includes(tab))
}
