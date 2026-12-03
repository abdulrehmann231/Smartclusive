import { describe, expect, it } from 'vitest'
import { CATEGORIES, WORDS, findCategory, findWord, spellable, wordsIn } from '../src/data/vocabulary'

describe('word bank', () => {
  it('has every topic of the vocabulary list, with a picture for each word', () => {
    expect(CATEGORIES.map((c) => c.id)).toEqual(expect.arrayContaining([
      'public-places', 'public-signs', 'school-things', 'school-instructions', 'school-environment',
    ]))
    for (const c of CATEGORIES) expect(wordsIn(c.id)).toHaveLength(c.count)
    expect(WORDS.length).toBeGreaterThanOrEqual(500)
    expect(WORDS.every((w) => w.emoji && findCategory(w.category))).toBe(true)
  })

  it('finds words whatever the case', () => {
    expect(findWord('ENTRANCE')?.indonesian).toBe('Masuk')
    expect(findWord('pencil')?.category).toBe('school-things')
  })

  it('only fingerspells letters and digits', () => {
    expect(spellable('café')).toBe('CAFE')
    expect(spellable("Teacher's desk")).toBe('TEACHERSDESK')
    expect(WORDS.every((w) => spellable(w.english).length > 0)).toBe(true)
  })
})
