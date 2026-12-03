import { describe, expect, it } from 'vitest'
import { CATEGORIES, WORDS, findCategory, findWord, spellable, wordsIn } from '../src/data/vocabulary'

describe('word bank', () => {
  it('has every topic of the vocabulary list, with a picture for each word', () => {
    expect(CATEGORIES.map((c) => c.id)).toEqual(['public-places', 'public-signs'])
    for (const c of CATEGORIES) expect(wordsIn(c.id)).toHaveLength(25)
    expect(WORDS).toHaveLength(50)
    expect(WORDS.every((w) => w.emoji && findCategory(w.category))).toBe(true)
  })

  it('finds words whatever the case', () => {
    expect(findWord('ENTRANCE')?.indonesian).toBe('Masuk')
    expect(findWord('hospital')?.category).toBe('public-places')
  })

  it('only fingerspells letters and digits', () => {
    expect(spellable('café')).toBe('CAFE')
    expect(spellable('No smoking')).toBe('NOSMOKING')
    expect(WORDS.every((w) => spellable(w.english).length > 0)).toBe(true)
  })
})
