// Cells beside a button's label: the terminal's own bar, two of padding each side, and an outline when it has one.
const OUTLINED = 7
const BARE = 5
const DISMISS = 1
const CARD_ROWS = 3
// Rows left for other mods' lines: a digit presses only a button that is fully on screen.
const SPARE_ROWS = 2

// Rows a bare button may take once its label wraps between words.
export const bareRows = (cells: number, columns: number): number =>
  cells + BARE <= columns ? 1 : Math.ceil(cells / Math.max(1, columns - BARE)) + 1

export type Layout = {
  // The options on each line, by index.
  lines: number[][]
  isOutlined: boolean
  // ✕ is a button like the others only where the whole row fits on one line; else it sits beside the question.
  isDismissBesideQuestion: boolean
}

// As many on a line as fit, a cell between them.
const pack = (labels: readonly number[], beside: number, columns: number): number[][] => {
  const lines: number[][] = []
  let used = 0
  labels.forEach((cells, i) => {
    const width = cells + beside
    const line = lines.at(-1)
    if (line !== undefined && used + 1 + width <= columns) {
      line.push(i)
      used += 1 + width
    } else {
      lines.push([i])
      used = width
    }
  })
  return lines
}

// `labels` and `question` are widths in cells.
export const layoutOf = (labels: readonly number[], question: number, columns: number, maxRows: number): Layout => {
  const whole = labels.reduce((sum, cells) => sum + cells + OUTLINED + 1, DISMISS + OUTLINED)
  const outlined = pack(labels, OUTLINED, columns)
  const isOneRow = whole <= columns
  const questionRows = Math.max(1, Math.ceil((question + (isOneRow ? 0 : DISMISS + BARE)) / Math.max(1, columns)))
  // A label wider than the pane wraps rather than being cut, since the press approves what it says; it goes without an outline.
  const isWhole = labels.every((cells) => cells + OUTLINED <= columns)
  const isOutlined = isWhole && questionRows + CARD_ROWS * outlined.length + SPARE_ROWS <= maxRows
  return {
    lines: isOutlined ? outlined : pack(labels, BARE, columns),
    isOutlined,
    isDismissBesideQuestion: !isOneRow || !isOutlined,
  }
}
