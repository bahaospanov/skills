import { expect, test } from 'claude-code/testing'

import { hiddenActs } from '../hooks/label'

test('a label names every shipping act its message approves', () => {
  const named: [label: string, prompt: string][] = [
    ['Merge', 'merge PR #12 into main'],
    ['Commit and push', 'commit the fix and push the branch'],
    ['Ship it', 'commit, push and open the PR'],
    ['Open PR', 'open a merge request'],
    ['Смержить', 'смержи !12'],
    ['Show diff', 'show me the diff of !12'],
    ['Not now', "don't merge yet, wait for the review"],
  ]
  for (const [label, prompt] of named) expect(hiddenActs(label, prompt)).toEqual([])

  const hidden: [label: string, prompt: string, acts: string[]][] = [
    ['Show diff', 'show the diff, then merge !12', ['merge']],
    ['Commit', 'commit and push', ['push']],
    ['Ship it', 'ship it and merge', ['merge']],
    ['Continue', 'открой мр и запушь', ['push', 'PR']],
    ['Merge', 'merge !12 and release', ['release']],
    ['Do not merge', 'merge !12', ['merge']],
  ]
  for (const [label, prompt, acts] of hidden) expect(hiddenActs(label, prompt)).toEqual(acts)
})
