// 2026-12-23: a session whose turn had ended looked idle while a command of its own waited hours for a job elsewhere,
// and the user had to ask the agent whether anything was running.
import { atom, read, update } from 'claude-code'
import type { AgentStatus, EngineInterface, Register, Timer } from 'claude-code'

import type { Item } from '../types'
import { forgeWait, isSameWait } from './forge'
import { fireTime, lineOf } from './line'

const items = atom({ plugin: 'in-flight', key: 'items' } as const, [])
const wakeups = atom({ plugin: 'in-flight', key: 'wakeups' } as const, [])
const clock = atom({ plugin: 'in-flight', key: 'clock' } as const, 0)
const light = atom({ plugin: 'traffic-light', key: 'light' } as const, null)
const tracked = atom({ plugin: 'traffic-light', key: 'pr' } as const, null)

const POLL_MS = 5000
// A wakeup that is due starts a turn, whose end lists the wakeups anew; an interrupted turn doesn't.
const WAKEUP_GRACE_MS = 60_000
const WORKING_AGENT: ReadonlySet<AgentStatus> = new Set(['pending', 'running', 'waiting'])

let ticking: Timer | undefined
let checking = false

const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim()

const forgeOf = (command: string | undefined) => {
  const forge = command === undefined ? undefined : forgeWait(command)
  return forge === undefined ? {} : { forge }
}

async function add($: EngineInterface, item: Item) {
  const now = await $.clock.now()
  await update($, clock, () => now)
  await update($, items, all => [...all.filter(other => other.id !== item.id), item])
  startTicking($)
}

// Observed on 2.1.357: a background command holds its output file open until it ends, killed or with its output
// redirected too. A monitor doesn't. Undefined means no telling, and the entry stands until the next turn's end.
async function isAlive($: EngineInterface, output: string): Promise<boolean | undefined> {
  try {
    const { exitCode, stdout, stderr } = await $.process.run(['lsof', '-t', '--', output], { timeoutMs: 4000 })
    if (stdout.trim() !== '') return true
    if (/no such file/i.test(stderr)) return false
    return exitCode === 1 && stderr.trim() === '' ? false : undefined
  } catch {
    return undefined
  }
}

async function check($: EngineInterface) {
  const now = await $.clock.now()
  const all = await read($, items)
  const agents = all.some(item => item.type === 'subagent') ? await $.agent.list().catch(() => undefined) : undefined
  const ended = new Set<string>()
  await Promise.all(
    all.map(async item => {
      const agent = agents?.find(one => one.id === item.id)
      const hasEnded =
        (item.endsBy !== undefined && now >= item.endsBy) ||
        (item.type === 'subagent' && agents !== undefined && (agent === undefined || !WORKING_AGENT.has(agent.status))) ||
        (item.output !== undefined && (await isAlive($, item.output)) === false)
      if (hasEnded) ended.add(item.id)
    }),
  )
  if (ended.size > 0) await update($, items, current => current.filter(item => !ended.has(item.id)))
  const isDue = (at: number | undefined) => at !== undefined && now > at + WAKEUP_GRACE_MS
  if ((await read($, wakeups)).some(one => isDue(one.at)))
    await update($, wakeups, current => current.filter(one => !isDue(one.at)))
  await update($, clock, () => now)
  if ((await read($, items)).length === 0 && (await read($, wakeups)).length === 0) stopTicking()
}

function startTicking($: EngineInterface) {
  ticking ??= $.clock.every(POLL_MS, () => {
    if (checking) return
    checking = true
    void check($)
      .catch(() => {})
      .finally(() => {
        checking = false
      })
  })
}

function stopTicking() {
  ticking?.cancel()
  ticking = undefined
}

export const register: Register = on => {
  // A reloaded module's timer is gone while its entries stay.
  on('session.start', async ($, e, next) => {
    if ((await read($, items)).length > 0 || (await read($, wakeups)).length > 0) startTicking($)
    return next(e)
  })

  on('session.end', async ($, e, next) => {
    await update($, items, all => all.filter(item => item.output !== undefined || item.type === 'subagent'))
    await update($, wakeups, () => [])
    return next(e)
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const startedAt = await $.clock.now()
    const ran = await next(e)
    try {
      if (ran.deny === undefined && ran.isError !== true && ran.result.backgroundTaskId !== undefined)
        await add($, {
          id: ran.result.backgroundTaskId,
          type: 'shell',
          label: oneLine(e.description ?? e.command),
          startedAt,
          ...forgeOf(e.command),
          ...(ran.result.backgroundOutputPath === undefined ? {} : { output: ran.result.backgroundOutputPath }),
        })
    } catch {}
    return ran
  })

  on('tool.call', { tool: 'Monitor' }, async ($, e, next) => {
    const startedAt = await $.clock.now()
    const ran = await next(e)
    try {
      if (ran.deny === undefined && ran.isError !== true)
        await add($, {
          id: ran.result.taskId,
          type: 'monitor',
          label: oneLine(e.description),
          startedAt,
          ...forgeOf(e.command),
          ...(ran.result.timeoutMs > 0 ? { endsBy: startedAt + ran.result.timeoutMs } : {}),
        })
    } catch {}
    return ran
  })

  on('tool.call', { tool: 'Workflow' }, async ($, e, next) => {
    const startedAt = await $.clock.now()
    const ran = await next(e)
    try {
      if (ran.deny === undefined && ran.isError !== true && ran.result.error === undefined)
        await add($, {
          id: ran.result.taskId,
          type: 'workflow',
          label: oneLine(ran.result.workflowName ?? e.name ?? 'workflow'),
          startedAt,
        })
    } catch {}
    return ran
  })

  on('tool.call', { tool: 'TaskStop' }, async ($, e, next) => {
    const ran = await next(e)
    try {
      const id = e.task_id ?? e.shell_id
      if (ran.deny === undefined && ran.isError !== true) await update($, items, all => all.filter(item => item.id !== id))
    } catch {}
    return ran
  })

  on('agent.spawn', async ($, e, next) => {
    const startedAt = await $.clock.now()
    const spawned = await next(e)
    try {
      if (spawned.agentId !== undefined && e.background && e.workflow === undefined && e.parentAgentId === undefined)
        await add($, { id: spawned.agentId, type: 'subagent', label: oneLine(e.description ?? 'subagent'), startedAt })
    } catch {}
    return spawned
  })

  on('classic.Stop', async ($, e, next) => {
    try {
      const now = await $.clock.now()
      const tasks = e.background_tasks
      if (tasks !== undefined) {
        const nested = new Set((await $.agent.list().catch(() => [])).filter(one => one.parentId !== undefined).map(one => one.id))
        await update($, items, all =>
          tasks
            .filter(task => !nested.has(task.id))
            .map(
              task =>
                all.find(item => item.id === task.id) ?? {
                  id: task.id,
                  type: task.type,
                  label: oneLine(task.description || task.command || task.name || task.type),
                  startedAt: now,
                  ...forgeOf(task.command),
                },
            ),
        )
      }
      const crons = e.session_crons
      if (crons !== undefined)
        await update($, wakeups, () =>
          crons.map(cron => {
            const at = cron.recurring ? undefined : fireTime(cron.schedule, now)
            return at === undefined ? { schedule: cron.schedule } : { schedule: cron.schedule, at }
          }),
        )
      await update($, clock, () => now)
      startTicking($)
    } catch {}
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const isLightWaiting = (await read($, light))?.color === 'yellow'
    const url = await read($, tracked)
    const running = (await read($, items)).filter(
      ({ forge }) => !(isLightWaiting && forge !== undefined && isSameWait(forge, url)),
    )
    const waking = await read($, wakeups)
    if (e.props.hasSurvey || (running.length === 0 && waking.length === 0)) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const { head, rest } = lineOf(running, waking, await read($, clock), e.props.bodyColumns)
    return (
      <Box>
        <Text wrap="truncate">
          <Text weight="bold">{head}</Text>
          <Text dimColor>{rest}</Text>
        </Text>
      </Box>
    )
  })
}
