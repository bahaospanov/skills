const INVOKED = /(?:^|[;&|\n])\s*(?:cd\s+\S+\s*&&\s*)*git\s+c(?:ommit)\b/

const CONVENTIONAL = /^(feat|fix|chore|docs|refactor|test|perf|build|ci|style|revert)(\([a-z0-9._/-]+(,[a-z0-9._/-]+)*\))?!?: .+/

const PREEMPT =
  /\b(no|not?)\s+(\w+\s+){0,2}(change[sd]?|touched|affected|impact)\b|\bnothing (else )?(changed|touched|moved)\b|\b(also|additionally|for completeness|worth noting)\b.*\bunchanged\b/i

// `--trailer` takes `key=value` as well as `key: value`; the noreply@anthropic.com address alone names it too.
const AI_COAUTHOR = /co-authored-by\s*[:=][^\n]*\b(claude|anthropic)\b/i
// Claude Code's own footer: `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.
const AI_GENERATED = /\bgenerated\s+(with|by)\s+\[?claude\b/i

export type MessageSource = { text: string } | { file: string } | undefined

export const invokesCommit = (command: string) => INVOKED.test(command)

// Wider than invokesCommit (`git -C dir commit` too): it only decides whether Haiku is asked, and Haiku gates again.
export const runsGitCommit = (command: string) =>
  /(?:^|[;&|\n(])\s*(?:cd\s+\S+\s*&&\s*)*git\s+(?:-C\s+\S+\s+)?commit\b/.test(command)

const HEREDOC = /<<-?\s*(['"]?)(\w+)\1([^\n]*)\n([\s\S]*?)\n[ \t]*\2(?=\n|\)|$)/g
const COMMIT_STEP = /^\s*git\s+(?:-C\s+\S+\s+)?commit\b/

// The steps of a command line: split where the shell would, never inside quotes.
const steps = (command: string): string[] => {
  const found: string[] = []
  let step = ''
  let quote = ''
  for (let i = 0; i < command.length; i++) {
    const char = command.charAt(i)
    if (char === '\\' && quote !== "'") {
      step += char + command.charAt(++i)
    } else if (quote === '' && /[;&|\n()]/.test(char)) {
      found.push(step)
      step = ''
    } else {
      if (quote === '' && (char === '"' || char === "'")) quote = char
      else if (char === quote) quote = ''
      step += char
    }
  }
  return [...found, step]
}

// Each commit a command makes, alone: a PR's body, another commit or a file written beside it is not its message.
// The whole command where the commit can't be told apart.
export const commitsIn = (command: string): string[] => {
  const heredocs: string[] = []
  const flat = command.replace(HEREDOC, (_, quote: string, tag: string, rest: string, body: string) => {
    heredocs.push(`<<${quote}${tag}${quote}\n${body}\n${tag}`)
    return `\u0000${heredocs.length - 1}\u0000${rest}`
  })
  const commits = steps(flat)
    .filter((step) => COMMIT_STEP.test(step))
    .map((step) => step.trim().replace(/\u0000(\d+)\u0000/g, (_, i: string) => heredocs[Number(i)] ?? ''))
  return commits.length > 0 ? commits : [command]
}

export const hasBody = (message: string) => message.split(/\r?\n/).filter((line) => line.trim() !== '').length > 1

export const messageFrom = (command: string): MessageSource => {
  if (command.includes('--no-edit')) return undefined
  const heredoc = command.match(/-F\s*-\s*<<'?(\w+)'?\n([\s\S]*?)\n\1/)
  if (heredoc?.[2] !== undefined) return { text: heredoc[2] }
  const dashM = [...command.matchAll(/-m\s+(['"])([\s\S]*?)\1/g)].map((m) => m[2] ?? '')
  if (dashM.length > 0) return { text: dashM.join('\n\n') }
  const file = command.match(/-F\s+(\S+)/)?.[1]
  return file === undefined ? undefined : { file }
}

// The command is read too: a `--trailer` flag never shows up in the message text.
export const aiAttributionViolations = (command: string, message: string | undefined) => {
  const says = (pattern: RegExp) => pattern.test(command) || (message !== undefined && pattern.test(message))
  return [
    ...(says(AI_COAUTHOR) ? ['a Co-Authored-By trailer credits Claude; commit without it'] : []),
    ...(says(AI_GENERATED) ? ['a "Generated with Claude" line credits Claude; commit without it'] : []),
  ]
}

const quoted = (text: string) => (text.includes("'") && !text.includes('"') ? `"${text}"` : `'${text.replace(/'/g, "\\'")}'`)

export const commitMessageViolations = (text: string): string[] => {
  const lines = text
    .trim()
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '')
  const [subject, ...body] = lines
  if (subject === undefined) return []
  const found: string[] = []
  if (!CONVENTIONAL.test(subject)) found.push(`first line is not Conventional Commits: ${quoted(subject.slice(0, 70))}`)
  return found
}

// A pattern, and real causes match it ("X was not touched by the migration"), so it advises and never denies.
export const preAnswers = (text: string): string | undefined => {
  const body = text.trim().split(/\r?\n/).slice(1).filter((line) => line.trim() !== '')
  const hits = body.filter((line) => PREEMPT.test(line)).map((line) => line.trim().slice(0, 90))
  return hits.length === 0 ? undefined : `pre-answers a reviewer instead of saying why:\n      ${hits.slice(0, 3).join('\n      ')}`
}
