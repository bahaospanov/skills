import { atom, read, update } from 'claude-code'
import type { AgentStatus, EngineInterface, Register, Timer } from 'claude-code'

type Engine = EngineInterface

const CLOSE_SECONDS = 60
const LOOK_MS = 5000
const WORKING_AGENT: ReadonlySet<AgentStatus> = new Set(['pending', 'running', 'waiting'])
const BAR = 40
// `herdr agent start <name>`; the name is caught only when typed out, not when it is a shell variable.
const START = /\bherdr\b[^\n;|&]*?\bagent\s+start\b(?:\s+(["']?)([A-Za-z0-9][\w.-]*)\1(?=\s|$))?/g

const closing = atom({ plugin: 'agent-lifecycle', key: 'closing' } as const, null)
const clock = atom({ plugin: 'agent-lifecycle', key: 'clock' } as const, 0)
const keptOpen = atom({ plugin: 'agent-lifecycle', key: 'keptOpen' } as const, null)
const children = atom({ plugin: 'agent-lifecycle', key: 'children' } as const, [])
const done = atom({ plugin: 'traffic-light', key: 'done' } as const, null)

let working = false
// The work done in a session that is no subtask, so herdr isn't asked at every look; the next turn asks again.
let notOurs: string | undefined
let ticking: Timer | undefined

// `herdr agent start <name>` names the agent it starts: a named Herdr agent is a subtask another agent started.
async function subtaskPane($: Engine) {
  const pane = (await $.env.get('HERDR_PANE_ID')) ?? ''
  if (pane === '') return undefined
  try {
    const out = await $.process.run(['herdr', 'agent', 'get', pane], { cwd: '/', timeoutMs: 20_000 })
    const agent = (JSON.parse(out.stdout) as { result?: { agent?: { name?: string | null } } }).result?.agent
    return out.exitCode === 0 && agent?.name ? pane : undefined
  } catch {
    return undefined
  }
}

// Closing the pane ends the session, and with it every subagent still working in it.
async function subagentsWorking($: Engine) {
  const agents = await $.agent.list().catch(() => [])
  return agents.some(agent => WORKING_AGENT.has(agent.status))
}

// The names of every agent open in Herdr, undefined when it can't be read.
async function openAgents($: Engine) {
  try {
    const out = await $.process.run(['herdr', 'agent', 'list'], { cwd: '/', timeoutMs: 20_000 })
    const { result } = JSON.parse(out.stdout) as { result: { agents: { name?: string | null }[] } }
    return out.exitCode === 0 ? result.agents.flatMap(agent => agent.name ?? []) : undefined
  } catch {
    return undefined
  }
}

// Herdr doesn't say who started an agent, so the session keeps the names of those it starts. A name the command
// doesn't spell out is an agent that wasn't open before it.
async function adopt($: Engine, command: string, before: readonly string[]) {
  const starts = [...command.matchAll(START)].map(found => found[2])
  const spelled = starts.flatMap(name => name ?? [])
  const appeared = starts.length > spelled.length ? ((await openAgents($)) ?? []) : []
  const started = [...spelled, ...appeared].filter(name => !before.includes(name))
  if (started.length === 0) return
  await update($, children, list => [...new Set([...list, ...started])], { lasts: 'transcript' })
}

// A child reports to this session by its name, which goes with the pane. Unreadable counts as open.
async function childrenOpen($: Engine) {
  const mine = await read($, children)
  if (mine.length === 0) return false
  const open = await openAgents($)
  return open === undefined || mine.some(name => open.includes(name))
}

async function closeWhenDone($: Engine) {
  const work = await read($, done)
  if (work === null || working || work === notOurs || (await read($, closing)) !== null) return
  if ((await read($, keptOpen)) === work || (await subagentsWorking($))) return
  const pane = await subtaskPane($)
  if (pane === undefined) notOurs = work
  if (pane === undefined || (await childrenOpen($)) || (await read($, done)) !== work || working || (await read($, closing)) !== null) return
  const now = await $.clock.now()
  await update($, clock, () => now)
  await update($, closing, () => ({ pane, work, endsAt: now + CLOSE_SECONDS * 1000 }))
  startTicking($)
}

function startTicking($: Engine) {
  stopTicking()
  ticking = $.clock.every(1000, () => {
    void (async () => {
      const count = await read($, closing)
      if (count === null) return stopTicking()
      if ((await read($, done)) !== count.work) return stopClosing($)
      const now = await $.clock.now()
      await update($, clock, () => now)
      if (now >= count.endsAt) await closePane($)
    })()
  })
}

function stopTicking() {
  ticking?.cancel()
  ticking = undefined
}

async function stopClosing($: Engine) {
  stopTicking()
  if ((await read($, closing)) !== null) await update($, closing, () => null)
}

async function keepOpen($: Engine, why: string) {
  const count = await read($, closing)
  if (count === null) return false
  await stopClosing($)
  await update($, keptOpen, () => count.work)
  $.ui.toast(`Pane close cancelled: ${why}`)
  return true
}

async function closePane($: Engine) {
  const count = await read($, closing)
  await stopClosing($)
  if (count === null) return
  await $.process.run(['herdr', 'pane', 'close', count.pane], { cwd: '/', timeoutMs: 20_000 }).catch(() => undefined)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'keep-open', description: 'Cancel the scheduled close of this Herdr pane' })
    if ((await read($, closing)) !== null) startTicking($)
    // The work is often finished by another session, with no event in this one, and a subagent can end without a turn.
    $.clock.every(LOOK_MS, () => void closeWhenDone($))

    return next(e)
  })

  on('command.run', { command: 'keep-open' }, async $ => ({
    text: (await keepOpen($, '/keep-open')) ? 'The pane stays open.' : 'No close was scheduled.',
  }))

  on('prompt.submit', async ($, e, next) => {
    if (e.origin.kind === 'composer' || e.origin.kind === 'bridge') await keepOpen($, 'a message was typed')
    return next(e)
  }).catch(($, e, next) => next(e))

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      working = true
      notOurs = undefined
      await stopClosing($)
    }
    return next(e)
  })

  on('turn.complete', ($, e, next) => {
    if (e.agentId === undefined) working = false
    return next(e)
  })

  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    if (e.command.search(START) === -1) return next(e)
    const before = await openAgents($)
    const ran = await next(e)
    if (before !== undefined) await adopt($, e.command, before).catch(() => undefined)
    return ran
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const count = await read($, closing)
    if (count === null || e.props.hasSurvey) return next(e)
    const { Box, Button, Text } = $.ui.resolve(e)
    const left = Math.max(0, Math.ceil((count.endsAt - (await read($, clock))) / 1000))
    const width = Math.max(10, Math.min(BAR, e.props.bodyColumns - 24))
    const filled = Math.min(width, Math.round((width * left) / CLOSE_SECONDS))
    return (
      <Box flexDirection="column">
        <Box>
          <Text color="success">⏻ Pane closes in {left}s </Text>
          <Text color="success">
            {'█'.repeat(filled)}
            <Text dimColor>{'░'.repeat(width - filled)}</Text>
          </Text>
        </Box>
        <Box>
          <Button key="keep-open" label="✋ Keep open" onPress={() => void keepOpen($, 'Keep open pressed')} />
          <Text> </Text>
          <Button key="close-now" label="❌ Close now" onPress={() => void closePane($)} />
        </Box>
      </Box>
    )
  })
}
