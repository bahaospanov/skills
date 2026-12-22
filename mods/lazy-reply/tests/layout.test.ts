import { expect, test } from 'claude-code/testing'

import { layoutOf } from '../hooks/layout'

test('outlines stay while they fit; then the buttons share lines, and only a short terminal drops them', () => {
  const labels = [29, 23, 27]
  const question = 41

  expect(layoutOf(labels, question, 120, 12)).toEqual({ lines: [[0, 1, 2]], isOutlined: true, isDismissBesideQuestion: false })
  expect(layoutOf(labels, question, 70, 12)).toEqual({ lines: [[0, 1], [2]], isOutlined: true, isDismissBesideQuestion: true })
  expect(layoutOf(labels, question, 50, 12)).toEqual({ lines: [[0], [1], [2]], isOutlined: true, isDismissBesideQuestion: true })
  expect(layoutOf(labels, question, 50, 11)).toEqual({ lines: [[0], [1], [2]], isOutlined: false, isDismissBesideQuestion: true })
  // A label the pane can't hold wraps, so it goes without an outline however tall the pane is.
  expect(layoutOf(labels, question, 30, 40).isOutlined).toBe(false)
  // The question wraps onto a second row, which the outlines then lack.
  expect(layoutOf(labels, question, 40, 12).isOutlined).toBe(false)
})
