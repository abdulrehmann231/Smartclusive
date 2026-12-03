// The word bank, grouped in categories. vocabulary.json is generated from the
// vocabulary spreadsheet by backend/scripts/build_vocabulary.py — do not edit it by hand.
import data from './vocabulary.json'

export interface Category {
  id: string
  english: string
  indonesian: string
  emoji: string
  hue: number
  count: number
}

export interface VocabWord {
  id: string
  category: string
  english: string
  indonesian: string
  emoji: string
  hue: number
}

export const CATEGORIES: Category[] = data.categories
export const WORDS: VocabWord[] = data.words

const byEnglish = new Map(WORDS.map((w) => [w.english.toLowerCase(), w]))
const byCategory = new Map(CATEGORIES.map((c) => [c.id, c]))

const byId = new Map(WORDS.map((w) => [w.id, w]))
export const findWordById = (id: string | undefined): VocabWord | undefined => (id ? byId.get(id) : undefined)
export const findWord = (english: string): VocabWord | undefined => byEnglish.get(english.trim().toLowerCase())
export const findCategory = (id: string | null | undefined): Category | undefined => (id ? byCategory.get(id) : undefined)
export const wordsIn = (category: string): VocabWord[] => WORDS.filter((w) => w.category === category)

/** Category name in the interface language. */
export const categoryName = (c: Category, lang: 'id' | 'en') => (lang === 'id' ? c.indonesian : c.english)

/** The letters and digits to fingerspell: accents dropped ("café" -> "CAFE"). */
export function spellable(text: string): string {
  return text.normalize('NFKD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '')
}
