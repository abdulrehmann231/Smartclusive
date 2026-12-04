import { describe, expect, it, vi } from 'vitest'

vi.mock('onnxruntime-web/wasm', () => ({ env: { wasm: {} }, InferenceSession: {}, Tensor: class {} }))
import { lenientLetter, letters } from '../src/services/bisindo'

const probs = (scores: Record<string, number>) => letters.map((l: string) => scores[l] ?? 0)

describe('lenientLetter', () => {
  it('accepts the expected letter when the pose is close (second guess)', () => {
    expect(lenientLetter(probs({ K: 0.45, R: 0.3 }), null, 'R')).toBe('R')
  })
  it('keeps the strict pick when the expected letter is unlikely', () => {
    expect(lenientLetter(probs({ K: 0.5, R: 0.1 }), null, 'R')).toBeNull()
  })
  it('does not accept when another letter is clearly certain', () => {
    expect(lenientLetter(probs({ K: 0.75, R: 0.2 }), 'K', 'R')).toBe('K')
  })
  it('does not accept a letter outside the top three', () => {
    expect(lenientLetter(probs({ A: 0.3, B: 0.25, C: 0.22, R: 0.19 }), null, 'R')).toBeNull()
  })
  it('leaves a strict match unchanged', () => {
    expect(lenientLetter(probs({ R: 0.9 }), 'R', 'R')).toBe('R')
  })
})
