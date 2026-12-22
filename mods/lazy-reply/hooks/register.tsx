import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Offer, Option } from '../types'
import { hiddenActs } from './label'

const offer = atom({ plugin: 'lazy-reply', key: 'offer' } as const, null)
const focused = atom({ plugin: 'lazy-reply', key: 'focused' } as const, null)

const OFFER_TOOL = /^mcp__(plugin_)?lazy-reply__offer$/
const MAX_OPTIONS = 5
const MAX_LABEL = 50
const MAX_PROMPT = 500

const RULE = `# Next-step buttons
The person can answer you with one press. When you end a turn waiting on them and the next step is definite (work ready to ship, an MR ready to merge, a choice between concrete options), call the lazy-reply \`offer\` tool as the last tool call of the turn, then write your final message. Call it again in each later turn that still waits.
Don't call it when nothing is waiting on the person, when the next step is open-ended, or to suggest optional extras. A question that must be answered in the middle of a turn still goes through AskUserQuestion.`

type Press = { onPress: () => Promise<void>; hotkey?: string; role?: 'dismiss' }

const text = (value: unknown, max: number): string | undefined => {
  const trimmed = typeof value === 'string' ? value.trim() : ''
  return trimmed === '' || trimmed.length > max ? undefined : trimmed
}

const parse = (input: { question?: unknown; options?: unknown }): Offer | string => {
  const question = text(input.question, 120)
  if (question === undefined) return 'question must be 1-120 characters'
  if (!Array.isArray(input.options) || input.options.length < 1 || input.options.length > MAX_OPTIONS)
    return `options must hold 1-${MAX_OPTIONS} items`
  const options: Option[] = []
  for (const item of input.options as { label?: unknown; prompt?: unknown; recommended?: unknown }[]) {
    const label = text(item?.label, MAX_LABEL)
    const prompt = text(item?.prompt, MAX_PROMPT)
    if (label === undefined || prompt === undefined)
      return `each option needs a label (1-${MAX_LABEL} characters) and a prompt (1-${MAX_PROMPT})`
    const hidden = hiddenActs(label, prompt)
    if (hidden.length > 0)
      return `the message of "${label}" approves a ${hidden.join(' and a ')} its label does not name; the person sees only the label, so name it there`
    options.push(item.recommended === true ? { label, prompt, recommended: true } : { label, prompt })
  }
  if (options.filter(o => o.recommended).length > 1) return 'only one option can be recommended'
  return { question, options }
}

const clear = async ($: EngineInterface) => {
  if ((await read($, offer)) !== null) await update($, offer, () => null)
}

const pick = async ($: EngineInterface, option: Option) => {
  await clear($)
  await $.prompt.submit({ text: option.prompt, asUser: true, consent: `Pressed "${option.label}"` })
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.tool.register({
      name: 'offer',
      isDeferred: false,
      description:
        'Shows the person buttons above their input for the next step you are waiting on, so they press instead of typing. ' +
        'Call it last in a turn, only when the next step is definite: work ready to ship or merge, or a choice between concrete options. ' +
        'Each option is one real answer; mark the one you recommend, if any, and put it first. The buttons appear when the turn ends; ' +
        'any other tool call after this one, or a new message, removes them. ' +
        'It returns at once, with no answer: never act as if an option was picked.',
      inputSchema: {
        type: 'object',
        properties: {
          question: { type: 'string', description: 'What you wait on, in a few words: "MR !12 is green"' },
          options: {
            type: 'array',
            minItems: 1,
            maxItems: MAX_OPTIONS,
            items: {
              type: 'object',
              properties: {
                label: { type: 'string', description: `The button, 1-4 words, at most ${MAX_LABEL} characters: "Merge". It names every commit, push, merge, release or PR its prompt approves` },
                prompt: {
                  type: 'string',
                  description:
                    'The message the press writes for the person, in their voice, naming exactly what it approves: "merge !12"',
                },
                recommended: {
                  type: 'boolean',
                  description: 'Puts a star on it. At most one option, and none when you have no real preference',
                },
              },
              required: ['label', 'prompt'],
            },
          },
        },
        required: ['question', 'options'],
      },
    })
    return next(e)
  })

  on('prompt.compose', async ($, e, next) => {
    const { sections } = await next(e)
    return { sections: [...sections, { id: 'lazy-reply:rule', text: RULE, scope: 'session' }] }
  })

  on('tool.call', { tool: OFFER_TOOL }, async ($, e) => {
    if (e.agentId !== undefined) return { deny: 'lazy-reply: only the main conversation can offer buttons' }
    const parsed = parse(e as { question?: unknown; options?: unknown })
    if (typeof parsed === 'string') return { deny: `lazy-reply: ${parsed}` }
    await update($, offer, () => parsed)
    return { result: 'The buttons show when this turn ends. Nothing is picked yet: finish with your message.' }
  }).catch(() => ({ deny: "lazy-reply: couldn't show the buttons" }))

  // Work after the offer makes it stale.
  on('tool.call', async ($, e, next) => {
    if (e.agentId === undefined && !OFFER_TOOL.test(e.tool)) await clear($)
    return next(e)
  }).catch(($, e, next) => next(e))

  on('prompt.submit', async ($, e, next) => {
    await clear($)
    return next(e)
  }).catch(($, e, next) => next(e))

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) await clear($)
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined && e.reason !== 'answer') await clear($)
    return next(e)
  })

  on('session.end', async ($, e, next) => {
    await clear($)
    return next(e)
  })

  on('ui.focus', { component: 'AbovePrompt' }, async ($, e, next) => {
    const moved = await next(e)
    await update($, focused, () => e.element ?? null)
    return moved
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const now = await read($, offer)
    if (now === null || e.props.isWorking || e.props.hasSurvey || e.props.view.agentId !== undefined) return next(e)

    const { Box, Button, Text } = $.ui.resolve(e)
    const labels = now.options.map((o, i) => `${i + 1}: ${o.label}${o.recommended ? ' ⭐' : ''}`)
    // A button adds its padding, its border, the focus bar, a gap and the star's second cell; the dismiss button is the last 9 cells.
    const width = labels.reduce((sum, label) => sum + label.length + 9, 9)
    const isRow = width <= e.props.bodyColumns
    // Two rows are left for other mods' lines: a digit presses only a button that is fully on screen.
    const isTall = 1 + (isRow ? 3 : 3 * (labels.length + 1)) + 2 <= e.props.maxRows

    const at = e.props.isFocused ? await read($, focused) : null

    // The terminal draws its own bar left of a card under the pointer or the focus; the outline says it instead.
    const cover =
      e.surface === 'terminal' ? (
        <Box position="absolute" left={0} top={0} width={1} flexDirection="column">
          <Text>{isTall ? ' \n \n ' : ' '}</Text>
        </Box>
      ) : null
    const button = (key: string, label: string, rest: string, lit: string, press: Press) => {
      const isAt = at === key
      const outline = {
        borderStyle: isAt ? 'bold' : 'round',
        borderColor: isAt ? lit : rest,
        hover: { borderStyle: 'bold', borderColor: lit },
      }
      return (
        <Box key={`hover-${key}`}>
          <Button key={key} label={label} {...press}>
            <Box paddingX={2} {...(isTall ? outline : {})}>
              <Text weight="bold" color={isAt ? lit : rest} hover={{ color: lit }}>
                {label}
              </Text>
            </Box>
          </Button>
          {cover}
        </Box>
      )
    }

    return (
      <Box flexDirection="column">
        <Text weight="bold">{now.question}</Text>
        <Box flexDirection={isRow ? 'row' : 'column'} columnGap={1} alignItems={isRow ? 'center' : 'flex-start'}>
          {now.options.map((option, i) =>
            button(`option-${i + 1}`, labels[i] ?? option.label, 'suggestion', 'claude', {
              hotkey: String(i + 1),
              onPress: () => pick($, option),
            }),
          )}
          {button('dismiss', '✕', 'inactive', 'inactive', { role: 'dismiss', onPress: () => clear($) })}
        </Box>
      </Box>
    )
  })
}
