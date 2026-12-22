import { describe, expect, test } from 'claude-code/testing'
import { aiAttributionViolations, commitMessageViolations, commitsIn, invokesCommit, messageFrom, preAnswers, runsGitCommit } from '../hooks/commit-message'
import { commandDir } from '../hooks/shared/git-commands'

describe('commit-message', () => {
  test('Haiku is asked about any command that commits, git -C included', () => {
    expect(runsGitCommit('git commit -m "fix: x"')).toBe(true)
    expect(runsGitCommit('npm test && git commit -m x')).toBe(true)
    expect(runsGitCommit('git -C /repo commit -m x')).toBe(true)
    expect(runsGitCommit('git status')).toBe(false)
    expect(runsGitCommit('echo git commit')).toBe(false)
  })

  test('the directory git runs in comes from cd steps and -C', () => {
    expect(commandDir('git commit -m x')).toBeUndefined()
    expect(commandDir('cd /repo/wt && git commit -m x')).toBe('/repo/wt')
    expect(commandDir('cd ~/code/mods && git push')).toBe('~/code/mods')
    expect(commandDir('cd "/a b" && npm test && git commit -m x')).toBe('/a b')
    expect(commandDir('cd /repo && cd wt && git commit -m x')).toBe('/repo/wt')
    expect(commandDir('cd /repo && git -C wt commit -m x')).toBe('/repo/wt')
    expect(commandDir('git -C /mods commit -m x')).toBe('/mods')
    expect(commandDir('cd ~/code/git-tools && git status')).toBe('~/code/git-tools')
  })

  test('the message is read from -m, a heredoc or -F', () => {
    expect(invokesCommit('cd /repo && git commit -m x')).toBe(true)
    expect(invokesCommit('echo git commit')).toBe(false)
    expect(messageFrom(`git commit -m 'fix: a' -m 'body'`)).toEqual({ text: 'fix: a\n\nbody' })
    expect(messageFrom("git commit -F - <<'EOF'\nfeat: b\n\nwhy\nEOF")).toEqual({ text: 'feat: b\n\nwhy' })
    expect(messageFrom('git commit -F msg.txt')).toEqual({ file: 'msg.txt' })
    expect(messageFrom('git commit --amend --no-edit')).toBeUndefined()
  })

  test('each commit is read alone, apart from what else the command writes', () => {
    const body = "cat > body.md <<'E'\n## Summary\n\nIt's new; git commit -m \"wip\"\nE\n"
    const open = "gh pr create -F - <<'EOF'\n## Evidence\n\nNothing else changed.\nEOF"

    expect(commitsIn(`${body}cd /r && git add -A && git commit -q -m "feat: a (b); c" && git push && ${open}`)).toEqual([
      'git commit -q -m "feat: a (b); c"',
    ])
    expect(commitsIn(`git commit -F - <<'EOF' && git push\nfix: a\n\nwhy; it's subtle\nEOF\n${open}`)).toEqual([
      "git commit -F - <<'EOF'\nfix: a\n\nwhy; it's subtle\nEOF",
    ])
    expect(commitsIn('git commit -m "fix: a" b.ts; git -C /r commit -m \'fix: b\' 2>&1 | tail')).toEqual([
      'git commit -m "fix: a" b.ts',
      "git -C /r commit -m 'fix: b' 2>",
    ])
  })

  test('the subject must be Conventional Commits; a body pre-answering a reviewer is advised against', () => {
    expect(commitMessageViolations('fix(api): reject short secrets')).toEqual([])
    expect(commitMessageViolations('fix(api-py,infra): one change across two apps')).toEqual([])
    expect(commitMessageViolations('Fixed stuff')).toEqual([
      "first line is not Conventional Commits: 'Fixed stuff'",
    ])
    for (const subject of ['fix(api,): x', 'fix(,api): x', 'fix(api, infra): x']) {
      expect(commitMessageViolations(subject)).toEqual([`first line is not Conventional Commits: '${subject}'`])
    }
    expect(commitMessageViolations('fix: x\n\nNothing else changed.')).toEqual([])
    expect(preAnswers('fix: x\n\nNothing else changed.')).toBe('pre-answers a reviewer instead of saying why:\n      Nothing else changed.')
    expect(preAnswers('fix: x\n\nThe cache kept a stale key.')).toBeUndefined()
  })

  test('a Co-Authored-By trailer naming Claude or Anthropic is refused, in the message or as --trailer', () => {
    const refused = ['a Co-Authored-By trailer credits Claude; commit without it']
    expect(aiAttributionViolations('git commit -F msg', 'fix: x\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>')).toEqual(refused)
    expect(aiAttributionViolations('git commit -F msg', 'fix: x\n\nco-authored-by: Bot <noreply@anthropic.com>')).toEqual(refused)
    expect(aiAttributionViolations('git commit -m "fix: x" --trailer "Co-authored-by=Claude"', 'fix: x')).toEqual(refused)
    expect(aiAttributionViolations('git commit -m "fix: x"', undefined)).toEqual([])
    expect(aiAttributionViolations('git commit -F msg', 'fix: x\n\nCo-Authored-By: Jane <jane@example.com>')).toEqual([])
    expect(aiAttributionViolations('git commit -F msg', 'fix: claude.ai login\n\nCo-Authored-By: Jane <jane@example.com>')).toEqual([])
  })

  test('a "Generated with Claude" line is refused', () => {
    const footer = '🤖 Generated with [Claude Code](https://claude.com/claude-code)'
    expect(aiAttributionViolations('git commit -F msg', `fix: x\n\n${footer}`)).toEqual([
      'a "Generated with Claude" line credits Claude; commit without it',
    ])
    expect(aiAttributionViolations('git commit -F msg', 'fix: x\n\nGenerated by Claude')).toHaveLength(1)
    expect(aiAttributionViolations('git commit -F msg', `fix: x\n\n${footer}\n\nCo-Authored-By: Claude`)).toHaveLength(2)
    expect(aiAttributionViolations('git commit -F msg', 'fix: types generated with tsc')).toEqual([])
  })
})
