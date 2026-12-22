// A press approves the whole message, but the person sees only the label. So what git-gates would take from the message as a
// yes to ship, its label has to name too.
const word = (alternatives: string) => new RegExp(String.raw`(?<!\p{L})(?:${alternatives})(?!\p{L})`, 'giu')
const NEGATED = /(?<![\p{L}'])(don't|dont|do not|doesn't|never|no|not|without|stop|avoid|не|нет|нельзя|без|никогда)(\s+[^\s.,;!?]+){0,2}\s+$/iu
const CLAUSE = /[.,;!?\n]/

const COMMIT = String.raw`commit|(за)?комми[тч]\p{L}*`
const PUSH = String.raw`push|(за)?пуш\p{L}*`
const MERGE = String.raw`merg(e|ing)(?!\s+requests?)|(за|[св])?м[её]рд?ж\p{L}*(?!\p{L}|\s+реквест)`
const RELEASE = String.raw`deploy|release|tag|publish|(за)?депло[йи]\p{L}*|(за)?релиз\p{L}*|(за)?т[еэ]г\p{L}*`
const REQUEST = String.raw`pr|mr|(pull|merge)\s+requests?|пр|мр|(пулл?|м[её]рд?ж)\s+реквест\p{L}*`

// Each act a message can approve, and the words that say it on a label. "Ship" is commit, push and open the PR.
const ACTS = [
  { act: 'commit', inMessage: COMMIT, onLabel: `${COMMIT}|ship` },
  { act: 'push', inMessage: PUSH, onLabel: `${PUSH}|ship` },
  { act: 'merge', inMessage: MERGE, onLabel: MERGE },
  { act: 'release', inMessage: RELEASE, onLabel: RELEASE },
  { act: 'ship', inMessage: 'ship', onLabel: 'ship' },
  { act: 'PR', inMessage: REQUEST, onLabel: [REQUEST, COMMIT, PUSH, MERGE, RELEASE, 'ship'].join('|') },
].map(({ act, inMessage, onLabel }) => ({ act, inMessage: word(inMessage), onLabel: word(onLabel) }))

const says = (text: string, words: RegExp): boolean => {
  const plain = text.replace(/[’‘]/g, "'")
  return [...plain.matchAll(words)].some(m => !NEGATED.test(plain.slice(0, m.index).split(CLAUSE).at(-1) ?? ''))
}

// The acts the message says yes to that the label leaves out.
export const hiddenActs = (label: string, prompt: string): string[] =>
  ACTS.filter(({ inMessage, onLabel }) => says(prompt, inMessage) && !says(label, onLabel)).map(({ act }) => act)
