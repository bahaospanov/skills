import type { SessionMessage } from 'claude-code'
import { currentTurn } from './shared/git-commands'

export type Prompt = { text: string; human: boolean; turnId?: string | undefined; resumes?: true | undefined }

type Row = Prompt & { command: boolean }

// Transcript rows carry no origin, so the engine's own user-role rows are told apart by their markup: a skill's text or
// an image's caption sits inside a turn; another session's message or a compaction's summary opens one, as no one's word.
const ENGINE_MARKUP = /<task-notification>|<local-command-(caveat|stdout|stderr)>/
const INSIDE_TURN = /^(Base directory for this skill:|\(Re-invocation of \/|\[Image: )/
const NOT_TYPED = /^(Another Claude session sent a message|This session is being continued from a previous conversation)/
const REMINDER = /<system-reminder>[\s\S]*?<\/system-reminder>/g
const INTERRUPTED = /^\[Request interrupted by user( for tool use)?\]$/
const COMMAND = /<command-name>([^<]*)<\/command-name>/

const typed = (text: string) => {
  const command = COMMAND.exec(text)?.[1]
  return command === undefined ? text : `${command} ${/<command-args>([\s\S]*?)<\/command-args>/.exec(text)?.[1] ?? ''}`.trim()
}

const rowsOf = (messages: readonly SessionMessage[]): Row[] =>
  messages
    .filter((m) => m.role === 'user' && !m.toolResults?.length && !ENGINE_MARKUP.test(m.text))
    .map((m) => m.text.replace(REMINDER, '').trim())
    .filter((text) => text !== '' && !INSIDE_TURN.test(text))
    .map((text) => ({ text: typed(text), human: !NOT_TYPED.test(text), command: COMMAND.test(text) }))

export const standIn = (messages: readonly SessionMessage[], count: number): Prompt[] =>
  rowsOf(messages)
    .map(({ text, human }) => ({ text, human }))
    .slice(-count)

export const interruptedLast = (messages: readonly SessionMessage[]) => INTERRUPTED.test(rowsOf(messages).at(-1)?.text ?? '')

const flat = (text: string) => text.replace(/\s+/g, ' ').trim()

const holds = (row: string, prompt: string) => {
  const [r, p] = [flat(row), flat(prompt)]
  return p !== '' && (r === p || r.startsWith(`${p} `))
}

const opensTurn = (prompt: Prompt) => prompt.human && prompt.turnId === undefined

// An earlier process's prompts count only while the transcript ends as they do: each turn the user opened has its row,
// newest first. A mid-turn message may have none, and a command the record never saw may sit between.
export const upToDate = (prompts: readonly Prompt[], messages: readonly SessionMessage[]) => {
  const rows = rowsOf(messages).filter((row) => row.human && !INTERRUPTED.test(row.text))
  let [p, r, matched] = [prompts.length - 1, rows.length - 1, false]
  while (p >= 0 && r >= 0) {
    const [prompt, row] = [prompts[p]!, rows[r]!]
    if (holds(row.text, prompt.text)) [p, r, matched] = [p - 1, r - 1, matched || opensTurn(prompt)]
    else if (!opensTurn(prompt)) p--
    else if (row.command) r--
    else return false
  }
  return matched
}

const CONTINUES = new RegExp(
  String.raw`^(?:(?:ok(?:ay)?|yes|yeah|yep|sure|alright|please|pls|now|so|then|and|ок(?:ей)?|да|ну|давай)[\s,]+)*` +
    String.raw`(?:go on|go ahead|go|carry on|keep going|continue|proceed|resume|продолж[а-яё]*|дальше|го|погнали|давай)` +
    String.raw`(?:[\s,]+(?:please|pls|then|now|with it|where you left off|from there|дальше|пожалуйста))*[\s.!…]*$`,
  'iu',
)

export const continues = (text: string) => CONTINUES.test(text.trim())

export const turnOf = <P extends Prompt>(prompts: readonly P[]): P[] => {
  const turn = currentTurn([...prompts])
  if (!turn[0]?.resumes || turn.length === prompts.length) return turn
  return [...turnOf(prompts.slice(0, prompts.length - turn.length)), ...turn]
}

// UTF-16 units: with the sessions kept, three bytes each stays under the store's 4 MiB.
const RECORD_BUDGET = 64 * 1024

type Kept = { at: number; prompts: Prompt[] }

export const recordOf = (prompts: readonly Prompt[], at: number): Kept | undefined => {
  let kept: Prompt[] = prompts.map(({ text, human, turnId, resumes }) => ({
    text,
    human,
    ...(turnId === undefined ? {} : { turnId }),
    ...(resumes ? { resumes } : {}),
  }))
  while (kept.length > 0 && JSON.stringify(kept).length > RECORD_BUDGET) kept = kept.slice(1)
  return kept.length === 0 ? undefined : { at, prompts: kept }
}

const isPrompt = (value: unknown): value is Prompt => {
  if (typeof value !== 'object' || value === null) return false
  const p = value as { [key: string]: unknown }
  return (
    typeof p['text'] === 'string' &&
    typeof p['human'] === 'boolean' &&
    (p['turnId'] === undefined || typeof p['turnId'] === 'string') &&
    (p['resumes'] === undefined || p['resumes'] === true)
  )
}

export const promptsOf = (record: unknown): Prompt[] => {
  if (typeof record !== 'object' || record === null || !('prompts' in record) || !Array.isArray(record.prompts)) return []
  return record.prompts.every(isPrompt) ? record.prompts : []
}

export const ageOf = (record: unknown) =>
  typeof record === 'object' && record !== null && 'at' in record && typeof record.at === 'number' ? record.at : 0
