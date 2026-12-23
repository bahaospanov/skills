import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { AgentStatus, On } from 'claude-code'

import { forgeWait, isSameWait } from '../hooks/forge'
import { elapsed, fireTime, lineOf } from '../hooks/line'

const BAND = {
  plugin: 'in-flight',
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
  },
} as const

const MINUTE = 60_000
const START = new Date(2026, 4, 10, 9, 0).getTime()

type World = { open: Set<string>; hasLsof: boolean; agents: Record<string, AgentStatus>; result: object; took: number }

const start = (on: On) => {
  const world: World = { open: new Set(), hasLsof: true, agents: {}, result: {}, took: 0 }
  const clock = mock.clock(on, { now: START })
  on('process.run', (_, e) => {
    if (!world.hasLsof) return { deny: 'spawn lsof ENOENT' }
    const isOpen = world.open.has(e.argv.at(-1) ?? '')
    const streams = { stderr: '', isStdoutTruncated: false, isStderrTruncated: false }
    return { value: { exitCode: isOpen ? 0 : 1, stdout: isOpen ? '4242\n' : '', ...streams } }
  })
  on('agent.list', () => ({
    value: Object.entries(world.agents).map(([id, status]) => ({
      id,
      description: id,
      type: 'general-purpose',
      status,
      kind: 'local_agent' as const,
      taskStatus: 'running' as const,
      label: id,
      startTime: START,
      cwd: '/',
      tokenCount: 0,
      tokenSamples: [],
      hasRow: true,
    })),
  }))
  on('tool.call', async () => {
    if (world.took > 0) await clock.advance(world.took)
    return { result: world.result }
  })
  on('classic.Stop', () => ({}))
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })
  return Object.assign(world, { clock })
}

const row = async ($: Engine) => {
  const ui = await $.ui.mount(BAND)
  const found = await ui.find({ type: 'Text', text: /⏳|⏰/ })
  await ui.unmount()
  return found?.text
}

const background = async ($: Engine, world: World, id: string, description: string) => {
  world.open.add(`/tasks/${id}`)
  world.result = { stdout: '', stderr: '', interrupted: false, backgroundTaskId: id, backgroundOutputPath: `/tasks/${id}` }
  await $.tool.call({ tool: 'Bash', command: 'make all', description })
}

const stop = ($: Engine, tasks: object[], crons: object[] = []) =>
  $.classic.Stop({ stop_hook_active: false, background_tasks: tasks, session_crons: crons } as Parameters<
    Engine['classic']['Stop']
  >[0])

const shell = (id: string, description: string) => ({ id, type: 'shell', status: 'running', description })

test('a command moved to the background counts from its start, and goes once its process is gone', async ($, on) => {
  const world = start(on)
  world.took = 2 * MINUTE
  await background($, world, 'b1', 'Build the site')
  expect(await row($)).toBe('⏳ 1 running · Build the site 2m')

  await stop($, [shell('b1', 'Build the site')])
  await world.clock.advance(MINUTE)
  expect(await row($)).toBe('⏳ 1 running · Build the site 3m')

  world.open.clear()
  await world.clock.advance(5000)
  expect(await row($)).toBeUndefined()
})

test('a foreground command shows nothing', async ($, on) => {
  const world = start(on)
  world.result = { stdout: 'ok', stderr: '', interrupted: false }
  await $.tool.call({ tool: 'Bash', command: 'make test', description: 'Run the tests' })
  expect(await row($)).toBeUndefined()
})

test("a turn's end drops what the engine no longer lists and adds what it does", async ($, on) => {
  const world = start(on)
  world.hasLsof = false
  await background($, world, 'b1', 'Build the site')
  await world.clock.advance(MINUTE)
  expect(await row($)).toBe('⏳ 1 running · Build the site 1m')

  await stop($, [{ id: 'w1', type: 'workflow', status: 'running', description: 'Review the menu', name: 'review' }])
  expect(await row($)).toBe('⏳ 1 running · Review the menu 0s')
  await stop($, [])
  expect(await row($)).toBeUndefined()
})

test('between turns a finished subagent and an expired monitor go', async ($, on) => {
  const world = start(on)
  world.agents = { a1: 'running' }
  await stop($, [{ id: 'a1', type: 'subagent', status: 'running', description: 'Check the recipes' }])
  world.result = { taskId: 'm1', timeoutMs: 3 * MINUTE }
  await $.tool.call({ tool: 'Monitor', command: 'tail -f log', description: 'Errors in the log', timeout_ms: 3 * MINUTE })
  expect(await row($)).toBe('⏳ 2 running · Check the recipes 0s · Errors in the log 0s')

  world.agents = { a1: 'completed' }
  await world.clock.advance(MINUTE)
  expect(await row($)).toBe('⏳ 1 running · Errors in the log 1m')
  await world.clock.advance(2 * MINUTE)
  expect(await row($)).toBeUndefined()
})

test('a wakeup shows its time, and goes once it is overdue', async ($, on) => {
  const world = start(on)
  await stop($, [], [{ id: 'c1', schedule: '30 9 10 5 *', recurring: false, prompt: 'check the oven' }])
  expect(await row($)).toBe('⏰ wakes 09:30')
  await world.clock.advance(32 * MINUTE)
  expect(await row($)).toBeUndefined()
})

test("a wait the traffic light shows is left out, another PR's or an unlit one stays", async ($, on) => {
  const world = start(on)
  const lamp = { color: 'yellow' as 'yellow' | 'green' }
  on('state.get', { plugin: 'traffic-light', key: 'light' }, () => ({
    value: { value: { color: lamp.color, reason: '#7 open' }, version: 1 },
  }))
  on('state.get', { plugin: 'traffic-light', key: 'pr' }, () => ({
    value: { value: 'https://github.com/o/r/pull/7', version: 1 },
  }))
  const command = (id: string, description: string, text: string) => ({ ...shell(id, description), command: text })
  await stop($, [
    command('b1', 'Wait for the checks', 'gh pr checks 7 --watch'),
    command('b2', 'Wait for the other PR', 'gh pr checks 8 --watch'),
    command('b3', 'Build the site', 'make all'),
  ])
  expect(await row($)).toBe('⏳ 2 running · Wait for the other PR 0s · Build the site 0s')

  lamp.color = 'green'
  expect(await row($)).toBe('⏳ 3 running · Wait for the checks 0s · Wait for the other PR 0s · Build the site 0s')
})

test('only a command that watches or polls the forge is a forge wait', () => {
  const polling = 'until s=$(glab api projects/9/pipelines/12 | jq -r .status) && [ "$s" = success ]; do sleep 30; done'
  expect(forgeWait(polling)).toEqual({})
  expect(forgeWait('gh run watch 501 -R o/r --exit-status > run.log')).toEqual({ repo: 'o/r' })
  expect(forgeWait('while sleep 20; do curl -s "$API/projects/9/merge_requests/14"; done')).toEqual({ change: '14' })
  expect(forgeWait('gh pr view 7')).toBeUndefined()
  expect(forgeWait('sleep 600; make deploy')).toBeUndefined()

  const url = 'https://github.com/o/r/pull/7'
  expect([{}, { repo: 'O/R' }, { change: '7' }, { change: '17' }, { repo: 'o/other' }].map(one => isSameWait(one, url))).toEqual([
    true,
    true,
    true,
    false,
    false,
  ])
})

test('a narrow band keeps the oldest and counts the rest', () => {
  const items = ['Third', 'First', 'Second'].map((label, i) => ({ id: label, type: 'shell', label, startedAt: [30, 10, 20][i] ?? 0 }))
  const text = (columns: number) => {
    const { head, rest } = lineOf(items, [], 30, columns)
    return head + rest
  }
  expect(text(100)).toBe('⏳ 3 running · First 0s · Second 0s · Third 0s')
  expect(text(40)).toBe('⏳ 3 running · First 0s · +2 more')
})

test('times read as a person writes them, over a new year too', () => {
  expect([59_000, 60_000, 60 * MINUTE, 72 * MINUTE].map(elapsed)).toEqual(['59s', '1m', '1h', '1h 12m'])
  expect(fireTime('5 0 1 1 *', new Date(2026, 11, 31, 23, 0).getTime())).toBe(new Date(2027, 0, 1, 0, 5).getTime())
  expect(fireTime('*/5 * * * *', START)).toBeUndefined()
})
