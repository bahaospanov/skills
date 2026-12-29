# bahaospanov

Bakhtiyar Ospanov's agent skills, with [Matt Pocock's](https://github.com/mattpocock/skills) on board, and Claude Code mods: plugins built on function hooks.

## Skills

One install brings both sets: these skills, and Matt Pocock's from [`skills/mattpocock/`](skills/mattpocock/README.md), minus the ones these replace.

For any agent the [skills CLI](https://github.com/vercel-labs/skills) supports:

```sh
npx skills add bahaospanov/skills --skill <skill>
```

Or in Claude Code, all of them as one plugin, invoked as `/bahaospanov-skills:<skill>`:

```
/plugin marketplace add bahaospanov/skills
/plugin install bahaospanov-skills@bahaospanov
```

Pick one: installing both leaves every skill twice, and so does keeping `mattpocock-skills` installed beside either.

### User-invoked

Reachable only when you type them (Claude Code: `disable-model-invocation: true`; Codex: `policy.allow_implicit_invocation: false` in `agents/openai.yaml`).

- **[presentation](skills/presentation/SKILL.md)**: Phone-sized slides of what changed for a product's users, one changed place per slide: its page URL and desktop before/after shots with the change outlined, rendered as 4:5 PNGs with a caption to post in a chat; release builds its release album with it.
- **[release](skills/release/SKILL.md)**: Integration branch to production: fold fixup commits into their parent, cut waves around migrations and one-time steps, ship wave by wave with a runbook issue, then tag a SemVer release, move the shipped issues to production and close the ones their checks verify, and build a phone-sized release album.
- **[setup-skills](skills/setup-skills/SKILL.md)**: A repo's setup for the skills, the playbook's and Matt Pocock's: `docs/agents/issue-tracker.md` with the sections his skills look up (publish, fetch, blocking, wayfinding), `docs/agents/domain.md` for the glossary and ADRs, and `docs/agents/triage-labels.md`, the issue labels from one base set (type, priority, shipped to dev and production) set as work ships by the playbook's issue lifecycle, with the labels skills own and the project's own, which survive every re-run. Replaces [mattpocock/skills `setup-matt-pocock-skills`](https://github.com/mattpocock/skills/tree/main/skills/engineering/setup-matt-pocock-skills), whose flow and templates it adapts (MIT), and brings the tracker's labels in line.

### Model-invoked

Model- or user-reachable.

- **[mr](skills/mr/SKILL.md)**: Opening an MR or PR and writing its description: Summary, Evidence, Merge Danger and annotated screenshots. Its description is [mattpocock/skills `pr`](https://github.com/mattpocock/skills/tree/main/skills/engineering/pr) (MIT), whose Summary visuals come from Dex Horthy's [HumanLayer `show-me`](https://github.com/humanlayer/skills/tree/main/plugins/show-me/skills/show-me) (MIT).
- **[playbook](skills/playbook/SKILL.md)**: How a change goes from issue to merged branch and closed issue, in parts: issues, branches, commits, cleanup, the issue's lifecycle, with mr for the MR. A project states its facts (base branch, issue number format, deviations) in a `### Playbook` block of its AGENTS.md.
- **[scheme](skills/scheme/SKILL.md)**: ASCII schematic of a code change: control flow, data flow, before/after, or layers.
- **[test-design](skills/test-design/SKILL.md)**: How a test earns its place: each business rule told once, as one story through one seam, interaction checked by worked example, nothing too thin or too tangled to keep.

### Matt Pocock's

Every skill in the engineering and productivity folders of [mattpocock/skills](https://github.com/mattpocock/skills), copied from one pinned release into [`skills/mattpocock/`](skills/mattpocock/README.md) (MIT), which lists them. His `pr` gives way to mr, his `setup-matt-pocock-skills` to setup-skills, and his `triage` to the playbook's issue lifecycle; the sync rewrites the lines of his skills that point at them.

## Mods

Early access; the API changes between releases.

One mod per purpose. Why each one and each of its rules exists: [STORY.md](STORY.md).

| Mod | Purpose |
| --- | --- |
| [git-gates](#git-gates) | Git work happens on the user's word |
| [git-tidy](#git-tidy) | Git history stays tidy |
| [lean-docs](#lean-docs) | Docs worth keeping |
| [lean-comments](#lean-comments) | Comments worth keeping |
| [lean-scripts](#lean-scripts) | Scripts worth keeping |
| [lean-tests](#lean-tests) | Tests worth keeping |
| [traffic-light](#traffic-light) | The band says whether the session's work is done |
| [agent-lifecycle](#agent-lifecycle) | A finished Herdr subtask closes its own pane |
| [lazy-reply](#lazy-reply) | Answer Claude with a press instead of typing |
| [in-flight](#in-flight) | What still runs in the background, by name |

Haiku reviews are gated in code first, so a call that cannot fail the review
costs no model call. End-of-turn checks read the git diff of repos the turn
touched, Bash edits included, and show at most two one-line notices a session;
the report reaches Claude with your next message and is acted on when you ask.

### git-gates

Pushing is a deploy, so the agent needs the user's word in the current turn: the
prompt that opened it or one typed while it ran. A press on a lazy-reply button
counts as typing its message; a message any mod sends by itself does not. If a
consent check itself fails, the call is blocked.

| Check | Runs on | Needs | Then |
| --- | --- | --- | --- |
| consent | git commit, push, with or without git's own options (`git -C dir push`); opening a PR/MR; PR/MR merge | commit, push, ship, deploy, pr, mr, tag or release typed in the current turn (a message typed while it runs or a background task's report does not withdraw it); a push needs one of them other than commit, though "merge" re-pushes a branch already on origin that was rebased onto its moved base; opening needs pr, mr, pull request, merge request or ship; merge needs "merge", and "merge request" is not it; a protected branch must be named. Russian spellings count as the English words (закоммить, запушь, задеплой, тегни, зарелизь, пр, мр, смержи), but not past forms (запушил). A negated keyword ("don't push") does not count, and a no to the act itself refuses it, standing grant included, unless the turn also asks for it | Call denied |
| grants | Later commits in the session | A message asking for a commit per task, or the grant tool after an authorizing message | Commits spend the grant; pushes never |
| standing permission | Every later commit, push, PR/MR opening and merge in the session | Your message allowing an act for the whole run or session: "for the rest of this session", "every remaining task", "anytime you need", "don't ask me again". "merge" in it covers every step before the merge; otherwise only the acts it names | The act runs until you say "stop" or a no to any of them. A direct push to a protected branch still needs its name |
Protected branches come from a repo's own push policy file.
Integration branches are the protected ones; with no policy, the remote's default branch and any of dev, develop, main, master that exist.
Deleting a branch on origin needs no keyword, merged or not, unless it is an integration branch or the same command pushes something else. A "don't push" in the turn still refuses it. Worktree removal and local branch deletes are never gated.

### git-tidy

The rules' text lives in the [playbook](skills/playbook/SKILL.md).

| Check | Runs on | Needs | Then |
| --- | --- | --- | --- |
| messages | A git commit | Conventional Commits subject, no Co-Authored-By trailer naming Claude or Anthropic (in the message or a `--trailer` flag) and no "Generated with Claude Code" line | Commit denied |
| message advice | A git commit | No reviewer pre-answers ("no X changed"); then Haiku, for a message with a body: only when the cause is subtle. A PR's body in the same command is not part of the message | Commit runs; the user gets the advice |
| fresh base | Opening an MR/PR: `gh pr create`, `glab mr create`, a GitLab API POST to `merge_requests` | The source branch, as origin has it, contains the target's latest commit, fetched first; skipped when the message says not to rebase | Call denied |

### lean-docs

| Check | Runs on | Flags | Then |
| --- | --- | --- | --- |
| docs-review | A doc grown in a git checkout | Haiku: text nobody reads after the task (runbooks, setup pages, narration) | Claude gets the reason |
| docs-no-repeat-code | A doc line being written | Identifiers that already appear together in one code file | Claude gets the hint; the write goes ahead |
| limit-docs | The end of a turn | New or grown docs, prose outweighing code, doc lines repeating code | A one-line notice; say "trim docs" to act on it |

No check reads a skill's folder, the one holding `SKILL.md`, or anything under it: a skill is read again on every use.

Media and marketing work is out of scope too: a file its own checkout ignores (a local `reels/` or `renders/` folder) or one under a folder holding a `.lean-skip` file.

### lean-comments

No comments by default: keep the ones that record a measured number, a trap or
an invariant, cut the ones that restate the code or narrate the change.

| Check | Runs on | Flags | Then |
| --- | --- | --- | --- |
| limit-edits | A Write or Edit | More than 3 added comment lines, or a comment-heavy region around an edit that adds comments | Claude gets the guidance |
| limit-turns | The end of a turn | More than 3 new comment lines per file in the turn's diff | A one-line notice; say "trim comments" to act on it |

No check reads a file installed under `~/.agents/skills`, `~/.claude/skills` or `~/.claude/plugins`: it is someone else's code. A link from there into a checkout is followed, and the file is checked.

Media and marketing work is out of scope too: a file its own checkout ignores (a local `reels/` or `renders/` folder) or one under a folder holding a `.lean-skip` file.

### lean-scripts

| Check | Runs on | Flags | Then |
| --- | --- | --- | --- |
| scripts-review | A script written or grown in a git checkout | Haiku: scripts you could just type again when needed | Claude gets the reason |

A script is a shell file, a file in a `scripts`, `bin`, `tools` or `ops` folder, or one starting with a shebang. A skill's folder is skipped: the skill runs its scripts on every use.

Media and marketing work is out of scope too: a file its own checkout ignores (a local `reels/` or `renders/` folder) or one under a folder holding a `.lean-skip` file.

### lean-tests

A test pins behaviour. Copy a component always shows is content: asserting it
types the copy a second time, and the test fails only when the wording changed
on purpose.

| Check | Runs on | Flags | Then |
| --- | --- | --- | --- |
| static-text | A UI test written or edited in a git checkout whose new lines check literal text: `getByText('…')`, a role's `name: '…'`, `toHaveTextContent('…')`, `toHaveText`, a snapshot | Haiku: assertions of text the component shows whatever its props, state, data or a user action | Claude gets the reason |

A UI test is a `.test` or `.spec` file in JSX or TSX, or one using Testing Library, Playwright or Vue Test Utils. Haiku reads it with the component beside it (`Card.test.tsx` → `Card.tsx`, or one folder up from `__tests__/`).

Media and marketing work is out of scope too: a file its own checkout ignores (a local `reels/` or `renders/` folder) or one under a folder holding a `.lean-skip` file.

### traffic-light

A band above the prompt says whether you can leave the session.

| Light | When |
| --- | --- |
| 🟢 safe to leave | The session has started no work yet; or the PR is merged into dev, develop, main or master, or the commit pushed straight to one of them, and that push's pipeline passed: every GitHub Actions run of it, or its newest GitLab pipeline on that branch; a run a newer push cancelled is judged by the newer one; a merged PR with no run yet is green once its branch is gone from the checkout and from origin, as cleanup leaves it |
| 🟡 waiting on PR | The PR is open, failing checks included, or merged with its pipeline still running, or none yet in its first three minutes while its branch remains; **waiting on MR** for the same on GitLab; **waiting on pipeline** while a commit pushed straight to an integration branch has runs going, or none yet in its first three minutes |
| 🔴 working | Claude is asking you, a turn is running where the light would be green, the repo holds uncommitted or unpushed work, a feature branch has no PR and sits on no integration branch, it closed unmerged or merged elsewhere, the pipeline failed, work began after the PR merged or the commit was pushed, or the forge can't be read |

A PR here is an MR on GitLab. Work starts with the session's first edit in a git checkout, commit, push, branch, worktree, issue or PR. The light follows the session's main work: the checkout Claude first edited a file in, or the one it marked with the `main` tool (`mcp__traffic-light__main`, given any path inside it). Edits, commits, pushes and PRs in any other checkout are side work: they leave the light as it was, and Claude is told so once per checkout. Once the main work is done, a session no parent started takes the next checkout it edits as its main work; a Herdr subtask keeps its one. A session that edited none is judged by its last push to an integration branch, as `git push` reported it, whichever ref it pushed (`git push origin <ref>:main`) and whatever the session's checkout holds, such as another session's uncommitted changes; a commit, branch, worktree, issue or PR after that push hands the light back to the checkout. A feature branch is judged by its own PR, and with none, as a push to the integration branch whose head on origin contains it (`git push origin HEAD:dev`), once its reflog shows a commit made on it (a commit, cherry-pick, revert, merge commit, or a rebase that replayed commits): a branch only created, fast-forwarded or rebased with nothing to replay has done no work yet, though that branch contains it; on an integration branch, or once the worktree is gone, by the PR a `gh pr` or `glab mr` command or a `merge_requests` API call last printed (output naming several, a listing, follows none), and with none, by the integration branch's pushed head. A turn that changes nothing, such as a question, ends green again. A turn that edits a file git does not ignore, or creates a commit, branch, worktree, issue or PR (`gh`, `glab`, or a curl POST to GitLab's API), leaves that merged PR or pushed commit unable to turn the light green: green waits for the new work's PR or push. The light refreshes after git, gh and glab commands and GitLab API calls, and every 30 seconds while yellow, or red with no turn running and nothing asked, so work another session commits, merges or cleans up turns it too. `/traffic-light` prints it; `/traffic-light demo` shows each color.

It runs `git` and reads the forge `origin` points at. A host named github (github.com or Enterprise) is read with `gh`, which must be on the PATH and signed in. A host named gitlab (gitlab.com or self-hosted), or the one `GITLAB_URL` names, is read through GitLab's REST API with the first of:

- `GITLAB_TOKEN` (`read_api` scope) in the environment Claude Code starts with, plus `GITLAB_URL` when the API is not https on the remote's host;
- the same two lines from an env file you opt into per clone, `git config traffic-light.envFile .env.infra` (relative to the main checkout, or absolute): only those lines are read, the file is never run;
- `glab` on the PATH, signed in to that host.

A token goes only to the host its `GITLAB_URL` names, or with none to the remote's host, and only in a header. Any other host, or a GitLab with none of the three, reads red: "can't read …".

### agent-lifecycle

A Herdr subtask closes its own pane once its work is done, whichever session merged it. Done is what [traffic-light](#traffic-light), installed with it, says: green for merged or pushed work. A row above the prompt counts down a minute, then `herdr pane close` runs:

```
⏻ Pane closes in 42s ████████████████████████████░░░░░░░░░░░░
[ ✋ Keep open ] [ ❌ Close now ]
```

Only a named agent closes, as `herdr agent start <name>` gives one: a tab you opened yourself stays. So does a subtask with a turn or a subagent running, and one that only wrote a report, since there is no merge to say it is done.

A subtask that started agents of its own outlives them, at any depth: its count starts once every agent it started with `herdr agent start` has closed, so each still has a parent to report to. One that never closes, such as a report-only one, holds its parent open until someone closes either.

A turn that starts stops the count, and it starts over at a minute when the turn ends. ✋ Keep open, a message typed into the session or `/keep-open` during the count keeps the pane open until other work is done; ❌ Close now closes it at once.

### lazy-reply

When a turn ends with Claude waiting on you and the next step is definite, such as work ready to ship or a choice between options, a row of buttons above the prompt holds the answers:

```
MR !12 is green
╭───────────────╮ ╭────────────────╮ ╭─────╮
│  1: Merge ⭐  │ │  2: Show diff  │ │  ✕  │
╰───────────────╯ ╰────────────────╯ ╰─────╯
```

Click one, or press its number while the input is empty. ⭐ marks the answer Claude recommends, if it recommends one.

A press sends the answer at once, as a message from you, and git-gates counts it as your word. You see only the button, so an offer is refused when a message approves a commit, push, merge, release or PR its button doesn't name.

The buttons go once you press one, press ✕ or send a message, or when Claude does more work. Claude offers them through the `offer` tool (`mcp__lazy-reply__offer`), told by the system prompt to call it only when the next step is definite; a subagent can't. In a narrow terminal the buttons take several lines and ✕ moves beside the question; in a short one a quiet background stands in for the outlines, so every button stays on screen.

### in-flight

While anything runs in the background, a row above the prompt names it, oldest first, with how long it has run:

```
⏳ 2 running · Build the docs site 12m · Review the parser 40s · wakes 14:30
```

It shows background commands, those moved there at their timeout included, subagents, workflows, monitors and the next scheduled wakeup. A command Claude waits for in its turn isn't shown: the transcript has it. A job on another machine shows only while a local command waits for it. While [traffic-light](#traffic-light) waits on a PR, an MR or its pipeline, a command watching the same one is left out, since the light already says it.

An entry goes when its work ends. Every finished turn rebuilds the row from Claude Code's own list. In between, every five seconds, `lsof` tells whether a command still holds its output file open, a subagent's status is read, and a monitor goes at its deadline. A workflow you stop by hand, or a command where `lsof` is missing, can stay until the next turn ends.

## Install mods

Mods load only with function hooks enabled, so export this in your shell profile first:

```sh
export CLAUDE_CODE_ENABLE_FUNCTION_HOOKS=1
```

Without it Claude Code skips the mods silently. Then, in Claude Code:

```
/plugin marketplace add bahaospanov/skills
/plugin install <mod>@bahaospanov
```

## Develop

One folder per mod, under `mods/`. `tsconfig.json` and `types/` are shared. An installed mod
carries only its own folder, so code two mods share is copied into each one's
`hooks/shared/`.

```sh
CLAUDE_CODE_ENABLE_FUNCTION_HOOKS=1 claude --plugin-dir ./mods/<mod> --debug
```

Saving a file under `mods/<mod>/hooks/` reloads the mod. Repeat `--plugin-dir` to
load several.

## Check

```sh
npm run typecheck                 # tsc over every mod and its tests
npm run check:shared              # hooks/shared/ copies are identical across mods
npm run check:continuations       # every mod sending follow-up prompts is named where git-gates reads them
npm run check:version             # every plugin.json carries package.json's version
claude plugin validate ./mods/<mod>    # what the engine sees the module hook and call
claude plugin test ./mods/<mod>        # the mod's tests/
```

## Types

`types/` is written by `/plugin-types types`, run inside a session started as
above. Regenerate, never edit, when:

- Claude Code updates (`head -1 types/claude-code.d.ts` vs `claude --version`)
- a plugin that adds to `$` is enabled or disabled
- an MCP server is connected or disconnected

Commit the result; `git diff types/` shows what the update changed.
