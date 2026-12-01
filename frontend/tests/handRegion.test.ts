import { expect, it } from 'vitest'
import { HandBoxMemory, ProbabilityAverage, handsBox, squareAround } from '../src/services/handRegion'

const box = (hands: number, x1 = 10) => ({ x0: 0, y0: 0, x1, y1: 10, hands })

it('frames both hands in pixels', () => {
  const b = handsBox([[{ x: .1, y: .2 }], [{ x: .6, y: .4 }]], 640, 480)!
  expect(b).toEqual({ x0: 64, y0: 96, x1: 384, y1: 192, hands: 2 })
  expect(squareAround(b, 1.5)).toEqual({ x: -16, y: -96, side: 480 })
  expect(handsBox([], 640, 480)).toBeNull()
})

it('keeps a two-hand box briefly when one hand is lost, then lets go', () => {
  const m = new HandBoxMemory()
  m.update(box(2, 50), 0)
  expect(m.update(box(1), 300)?.hands).toBe(2)
  expect(m.update(null, 450)?.hands).toBe(2)
  expect(m.update(box(1), 900)?.hands).toBe(1)
  expect(m.update(null, 2000)).toBeNull()
})

it('averages recent frames only', () => {
  const p = new ProbabilityAverage(2)
  p.add([1, 0]); p.add([0, 1])
  expect(p.add([0, 1])).toEqual([0, 1])
  p.clear()
  expect(p.add([1, 0])).toEqual([1, 0])
})
