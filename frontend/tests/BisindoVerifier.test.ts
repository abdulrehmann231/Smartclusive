import { describe, expect, it, vi } from 'vitest'

vi.mock('../src/services/bisindo', () => ({}))
import { SignVerifier } from '../src/services/bisindoSession'

const feed = (v: SignVerifier, l: string | null, from: number, n = 4) => {
  let s = v.state()
  for (let i = 0; i < n; i++) s = v.update(l, from + i * 100)
  return s
}

describe('SignVerifier', () => {
  it('spells a word only after each letter is held', () => {
    const v = new SignVerifier('cat')
    expect(feed(v, 'C', 0, 2).matched).toEqual([])
    expect(feed(v, 'C', 200).matched).toEqual(['C'])
    expect(feed(v, 'X', 700).feedback).toBe('different_sign')
    expect(feed(v, 'A', 1200).matched).toEqual(['C', 'A'])
    expect(feed(v, 'T', 1700).complete).toBe(true)
  })
  it('needs a release between repeated letters', () => {
    const v = new SignVerifier('OO')
    feed(v, 'O', 0)
    expect(feed(v, 'O', 400, 8).matched).toEqual(['O'])
    feed(v, null, 1200, 5)
    expect(feed(v, 'O', 1700).complete).toBe(true)
  })
  it('does not count uncertain frames or frames across a gap', () => {
    const v = new SignVerifier('A')
    v.update('A', 0); v.update('A', 100)
    expect(v.update('A', 3000).complete).toBe(false)
    v.update(null, 3100)
    expect(v.update('A', 3200).complete).toBe(false)
  })
})
