import { expect, mock, test } from 'claude-code/testing'
import type { Engine, Mounted } from 'claude-code/testing'
import type { AgentStatus, On } from 'claude-code'

const BAND = {
  plugin: 'agent-lifecycle',
  component: 'AbovePrompt',
  surface: 'terminal',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 10 },
    view: {},
  },
} as const

const WORK = 'https://github.com/o/r/pull/7'
const CLOSE = 'herdr pane close w1:p6A'
const ENDED = { turnId: 't1', answer: 'done', durationMs: 1_000, isAborted: false, reason: 'answer' } as const
const LOOK = 5_000

type Band = Mounted<'terminal', 'AbovePrompt'>
// `done` is what traffic-light publishes: the work its light is green for, or null.
type World = {
  done: string | null
  agentName: string | null
  agents: AgentStatus[]
  calls: string[]
  // The names open in Herdr, and those the next Bash command starts.
  herdr: string[]
  starts: string[]
  isHerdrDown: boolean
}

// Stands for the engine beneath the mod: traffic-light, herdr and the subagent list answer from `world`.
async function start($: Engine, on: On, world: Partial<World> = {}) {
  const full: World = {
    done: null,
    agentName: 'retry',
    agents: [],
    calls: [],
    herdr: ['retry', 'stranger'],
    starts: [],
    isHerdrDown: false,
    ...world,
  }
  const clock = mock.clock(on, { now: Date.parse('2026-10-25T10:01:00Z') })
  on('state.get', { plugin: 'traffic-light', key: 'done' }, () => ({ value: { value: full.done, version: 1 } }))
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('env.get', (_, e) => ({ value: e.name === 'HERDR_PANE_ID' ? 'w1:p6A' : undefined }))
  on('process.run', (_, e) => {
    const line = e.argv.join(' ')
    full.calls.push(line)
    const isList = line === 'herdr agent list'
    const result = isList ? { agents: full.herdr.map(name => ({ name })) } : { agent: { name: full.agentName } }
    const stdout = isList && full.isHerdrDown ? '' : JSON.stringify({ result })
    return { value: { exitCode: 0, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  on('tool.call', () => {
    full.herdr = [...full.herdr, ...full.starts]
    return { result: {}, text: '' }
  })
  on('agent.list', () => ({
    value: full.agents.map((status, i) => ({
      id: `a${i}`,
      description: 'a subagent',
      type: 'fork',
      status,
      kind: 'local_agent' as const,
      taskStatus: 'running' as const,
      label: 'a subagent',
      startTime: 0,
      cwd: '/',
      tokenCount: 0,
      tokenSamples: [],
      hasRow: true,
    })),
  }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.submit', (_, e) => ({ text: e.text }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  on('ui.toast', () => ({ value: undefined }))
  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })
  const publish = async (work: string | null) => {
    full.done = work
    await clock.advance(LOOK)
  }
  return Object.assign(full, { clock, publish })
}

async function closingIn(ui: Band) {
  return (await ui.find({ type: 'Text', text: /Pane closes in/ }))?.text
}

test("a subtask's pane closes a minute after its work is done, the row counting down", async ($, on) => {
  const world = await start($, on)
  const ui = await $.ui.mount(BAND)
  await world.clock.advance(120_000)
  expect(await closingIn(ui)).toBeUndefined()

  await world.publish(WORK)
  expect(await closingIn(ui)).toMatch(/in 60s/)
  await world.clock.advance(45_000)
  expect(await closingIn(ui)).toMatch(/in 15s/)
  expect(world.calls).not.toContain(CLOSE)

  await world.clock.advance(15_000)
  expect(world.calls).toContain(CLOSE)
  await ui.unmount()
})

test('work that is no longer done stops the count', async ($, on) => {
  const world = await start($, on)
  await world.publish(WORK)
  await world.clock.advance(30_000)
  await world.publish(null)

  await world.clock.advance(120_000)
  expect(world.calls).not.toContain(CLOSE)
})

test('a Herdr session no agent started stays open', async ($, on) => {
  const world = await start($, on, { agentName: null })
  await world.publish(WORK)

  await world.clock.advance(120_000)
  expect(world.calls).not.toContain(CLOSE)
})

const SUBAGENTS: { status: AgentStatus; closes: boolean }[] = [
  { status: 'pending', closes: false },
  { status: 'running', closes: false },
  { status: 'waiting', closes: false },
  { status: 'completed', closes: true },
  { status: 'failed', closes: true },
  { status: 'killed', closes: true },
]

for (const { status, closes } of SUBAGENTS) {
  test(`the pane stays open while a subagent works: ${status}`, async ($, on) => {
    const world = await start($, on, { agents: ['completed', status] })
    await world.publish(WORK)

    await world.clock.advance(120_000)
    expect(world.calls.includes(CLOSE)).toBe(closes)
  })
}

test('the pane closes a minute after its last subagent ends', async ($, on) => {
  const world = await start($, on, { agents: ['running'] })
  await world.publish(WORK)
  await world.clock.advance(120_000)
  expect(world.calls).not.toContain(CLOSE)

  world.agents = ['completed']
  await world.clock.advance(LOOK + 60_000)
  expect(world.calls).toContain(CLOSE)
})

const STARTS = [
  { id: 'named in the command', command: 'herdr agent start docs --kind claude --pane w1:p7', starts: ['docs'] },
  { id: 'named by a variable', command: 'for n in docs api; do herdr agent start "$n" --kind claude --pane "$p"; done', starts: ['docs', 'api'] },
]

for (const { id, command, starts } of STARTS) {
  test(`a subtask outlives the agents it started, and closes a minute after the last one does: ${id}`, async ($, on) => {
    const world = await start($, on, { starts })
    await $.tool.call({ tool: 'Bash', command })
    await world.publish(WORK)
    await world.clock.advance(120_000)
    expect(world.calls).not.toContain(CLOSE)

    world.herdr = ['retry', 'stranger', ...starts.slice(1)]
    await world.clock.advance(120_000)
    expect(world.calls.includes(CLOSE)).toBe(starts.length === 1)

    world.herdr = ['retry', 'stranger']
    await world.clock.advance(LOOK + 60_000)
    expect(world.calls).toContain(CLOSE)
  })
}

test('an agent still starting in the background holds its parent open once it appears', async ($, on) => {
  const world = await start($, on)
  await $.tool.call({ tool: 'Bash', command: 'herdr agent start docs --kind claude --pane w1:p7', run_in_background: true })
  world.herdr = [...world.herdr, 'docs']

  await world.publish(WORK)
  await world.clock.advance(120_000)
  expect(world.calls).not.toContain(CLOSE)
})

test('an agent someone else started does not hold the pane open, though this session tried its name', async ($, on) => {
  const world = await start($, on)
  await $.tool.call({ tool: 'Bash', command: 'herdr agent start stranger --kind claude --pane w1:p7' })
  await world.publish(WORK)

  await world.clock.advance(60_000)
  expect(world.calls).toContain(CLOSE)
})

test('a subtask with children stays open while Herdr cannot be read', async ($, on) => {
  const world = await start($, on, { starts: ['docs'] })
  await $.tool.call({ tool: 'Bash', command: 'herdr agent start docs --kind claude --pane w1:p7' })
  world.isHerdrDown = true
  await world.publish(WORK)

  await world.clock.advance(120_000)
  expect(world.calls).not.toContain(CLOSE)
})

test('a turn stops the count, and it starts over at a minute when the turn ends', async ($, on) => {
  const world = await start($, on)
  const ui = await $.ui.mount(BAND)
  await world.publish(WORK)
  await world.clock.advance(50_000)

  await $.turn.start({ text: 'the pipeline finished', turnId: 't1' })
  await world.clock.advance(30_000)
  expect(await closingIn(ui)).toBeUndefined()
  expect(world.calls).not.toContain(CLOSE)

  await $.turn.complete(ENDED)
  await world.clock.advance(LOOK)
  expect(await closingIn(ui)).toMatch(/in 60s/)
  await ui.unmount()
})

const KEEPERS = [
  { id: '✋ Keep open', keep: async (_: Engine, ui: Band) => void (await ui.press({ key: 'keep-open' })) },
  {
    id: 'a typed message',
    keep: async ($: Engine) =>
      void (await $.prompt.submit({ text: 'wait, one more thing', wait: false, origin: { kind: 'composer' } })),
  },
  {
    id: '/keep-open',
    keep: async ($: Engine) =>
      void (await $.command.run({
        command: 'keep-open',
        args: '',
        origin: { kind: 'composer' },
        presentation: { isFullscreen: false, columns: 120 },
      })),
  },
]

for (const { id, keep } of KEEPERS) {
  test(`${id} keeps the pane open through later turns, until other work is done`, async ($, on) => {
    const world = await start($, on)
    const ui = await $.ui.mount(BAND)
    await world.publish(WORK)

    await keep($, ui)
    await $.turn.start({ text: 'what did the pipeline run?', turnId: 't1' })
    await $.turn.complete(ENDED)
    await world.clock.advance(120_000)
    expect(await closingIn(ui)).toBeUndefined()
    expect(world.calls).not.toContain(CLOSE)

    await world.publish('https://github.com/o/r/pull/8')
    await world.clock.advance(60_000)
    expect(world.calls).toContain(CLOSE)
    await ui.unmount()
  })
}

test('❌ Close now closes the pane at once', async ($, on) => {
  const world = await start($, on)
  const ui = await $.ui.mount(BAND)
  await world.publish(WORK)

  await ui.press({ key: 'close-now' })
  expect(world.calls).toContain(CLOSE)
  await ui.unmount()
})
