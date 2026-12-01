import { expect, it } from 'vitest'
import { boxCrop } from '../src/services/boxCrop'

it('maps the guide to the video when nothing is cropped', () => {
  expect(boxCrop(640, 480, 320, 240, 0.5)).toEqual({ x: 200, y: 120, side: 240 })
})

it('accounts for the part of the video hidden by object-fit: cover', () => {
  // A 640x480 video in a 640x300 view is shown at scale 1, so 180 hidden rows do not change the box.
  expect(boxCrop(640, 480, 640, 300, 0.8)).toEqual({ x: 200, y: 120, side: 240 })
})
