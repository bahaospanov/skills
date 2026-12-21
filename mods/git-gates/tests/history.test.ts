import { describe, expect, test } from 'claude-code/testing'
import { continues } from '../hooks/history'

describe('history', () => {
  test('a prompt reads as carrying on only when it says nothing else', () => {
    const rows = [
      { text: 'go on', carriesOn: true },
      { text: 'Go on.', carriesOn: true },
      { text: 'ok, continue please', carriesOn: true },
      { text: 'keep going!', carriesOn: true },
      { text: 'продолжай', carriesOn: true },
      { text: 'давай дальше', carriesOn: true },
      { text: 'go on and use port 3001', carriesOn: false },
      { text: 'explain the pipeline instead', carriesOn: false },
      { text: 'go to dev', carriesOn: false },
    ]
    expect(rows.map((row) => ({ ...row, carriesOn: continues(row.text) }))).toEqual(rows)
  })
})
