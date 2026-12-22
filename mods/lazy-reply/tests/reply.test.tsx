import { expect, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'

const band = (props: { isWorking?: boolean; bodyColumns?: number; isFocused?: boolean } = {}) =>
  ({
    plugin: 'lazy-reply',
    component: 'AbovePrompt',
    surface: 'terminal',
    props: {
      hasSurvey: false,
      isCollapsed: false,
      isWorking: false,
      maxRows: 10,
      bodyColumns: 100,
      scroll: { offset: 0, bodyRows: 10 },
      view: {},
      ...props,
    },
  }) as const

const OFFER = {
  tool: 'mcp__lazy-reply__offer',
  question: 'MR !12 is green',
  options: [
    { label: 'Merge', prompt: 'merge !12' },
    { label: 'Show diff', prompt: 'show me the diff of !12' },
  ],
}

const engine = (on: On) => {
  const seen = { sent: [] as string[] }
  on('tool.call', () => ({ result: {} }))
  on('prompt.submit', (_, e) => {
    seen.sent.push(e.text)
    return { text: e.text }
  })
  return seen
}

const offer = ($: Engine, over: object = {}) => $.tool.call({ ...OFFER, ...over } as Parameters<Engine['tool']['call']>[0])

const isShown = async ($: Engine, props = {}) => {
  const ui = await $.ui.mount(band(props))
  const found = await ui.find({ key: 'option-1' })
  await ui.unmount()
  return found !== undefined
}

test('a press sends the answer at once, a merge included, and the row goes', async ($, on) => {
  const seen = engine(on)
  for (const key of ['option-1', 'option-2']) {
    await offer($)
    expect(await isShown($, { isWorking: true })).toBe(false)
    const ui = await $.ui.mount(band())
    await ui.press({ key })
    await ui.unmount()
    expect(await isShown($)).toBe(false)
  }
  expect(seen.sent).toEqual(['merge !12', 'show me the diff of !12'])
})

test('the row goes on dismiss, on a later tool call and on a typed message', async ($, on) => {
  engine(on)
  await offer($)
  const ui = await $.ui.mount(band({ bodyColumns: 20 }))
  await ui.press({ key: 'dismiss' })
  await ui.unmount()
  expect(await isShown($)).toBe(false)

  await offer($)
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  expect(await isShown($)).toBe(false)

  await offer($)
  await $.prompt.submit({ text: 'something else', wait: true, origin: { kind: 'composer' } })
  expect(await isShown($)).toBe(false)
})

test('a subagent, an offer with no options, or a label that hides a merge shows nothing', async ($, on) => {
  engine(on)
  await offer($, { agentId: 'a1' })
  expect(await isShown($)).toBe(false)
  await offer($, { options: [] })
  expect(await isShown($)).toBe(false)
  const refused = await offer($, { options: [{ label: 'Show diff', prompt: 'show the diff, then merge !12' }] })
  expect(refused.deny).toMatch(/approves a merge/)
  expect(await isShown($)).toBe(false)
})

test('only the option marked as recommended gets the star', async ($, on) => {
  engine(on)
  const [merge, diff] = OFFER.options
  const stars = async () => {
    const ui = await $.ui.mount(band())
    const found = await ui.find({ type: 'Text', text: /⭐/ })
    await ui.unmount()
    return found?.text
  }
  await offer($)
  expect(await stars()).toBeUndefined()
  await offer($, { options: [merge, { ...diff, recommended: true }] })
  expect(await stars()).toBe('2: Show diff ⭐')
})

test('the button the keyboard is on has the thick outline, until the band loses the keyboard', async ($, on) => {
  engine(on)
  on('ui.focus', { plugin: '*' }, () => ({}))
  await offer($)
  await $.ui.focus({
    component: 'AbovePrompt',
    requestId: 'above-prompt',
    plugin: 'lazy-reply',
    element: 'option-2',
    origin: { kind: 'person' },
  })
  const outlines = async (isFocused: boolean) => {
    const ui = await $.ui.mount(band({ isFocused }))
    const boxes = await ui.findAll({ type: 'Box' })
    await ui.unmount()
    return boxes.map(b => (b.props as { borderStyle?: string }).borderStyle).filter(Boolean)
  }
  expect(await outlines(true)).toEqual(['round', 'bold', 'round'])
  expect(await outlines(false)).toEqual(['round', 'round', 'round'])
})
