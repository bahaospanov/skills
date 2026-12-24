# Story

Why the mods in this repo exist, the tests a rule passes before it becomes one, and the incident behind each rule.

## How it got here

1. **Text rules failed.** The agent committed before the user said so. No CLAUDE.md line, memory or instruction stopped it; a hook in `~/.claude/settings.json` did.
2. **Hooks became mods.** On 2026-09-16 the settings hooks moved into mods, which carry code, tests and a version. The prompt hooks reviewing docs, scripts and commit bodies went into lean-repo verbatim, the consent guard into git-gates, and lean-comments was added. The same day they were regrouped, one mod per purpose.
3. **Mods grew.** Each new failure got a check: a push to a branch that had landed (09-21), commits that broke the project in between (10-01), cleanup before the pipeline passed (10-05). On 2026-10-15 a teammate's branches and MRs brought the tidy half: one commit per change, one feature per MR, fresh base, issue-first.
4. **Rules reached a team.** Rules made on personal projects now bind everyone in a project that enables the mods, and not all of them are seasoned programmers. git-gates' purpose, "Git work is authorized and tidy", holds two kinds of rule: authorized protects the person running the agent, tidy is project policy.
5. **Rules began moving back to text.** 1.15.0 turned a missing issue reference from a block into a note. 1.16.0 moved the MR description format out of git-gates into the mr-style skill.
6. **The playbook took the text.** On 2026-10-20 the workflow's rules, from issue to cleanup, went into one skill, the playbook, which a project adopts and feeds its own facts. mr-style folded into it, the mods began pointing to its parts, and each rule kept one home: the issue number, checked by both git-gates and issue-first, moved into issue-first alone.
7. **git-gates split in two.** The same day consent stayed in git-gates, for each person to install, and the team's checks moved to git-tidy, for a project to enable.
8. **Three mods and git-tidy's push checks went back to text.** On 2026-10-29 issue-first, git-cleanup and playbook-rules were removed, and git-tidy lost landed branch, every commit works, one commit per change and one feature per MR, on the user's call: too many mods to keep track of, the push checks slow and asking, and each rule already sat in the playbook. The text alone has to hold now, though boleiik PRs #205 and #209 showed an MR description drifting without a check. Their code and ledger rows were last in 3aaf1a9.

## The tests

### Mods guarantee, docs guide

A rule earns a mod only when both hold:

- the agent was seen breaking it while it existed only as text;
- a break is costly, or hard to see in time: an unauthorized commit, push or merge; an AI trailer in permanent history.

Every other rule is guidance. Its text lives in the playbook, or in the project's docs when it is that project's alone, where people and agents read it, and a mod may only point to it and coach.

### Operator or project

| | Operator rule | Project rule |
| --- | --- | --- |
| Protects | the person running the agent, and their control over it | shared code, history, the tracker |
| Examples | commit, push or merge only on my word | Conventional Commits, issue refs, every commit works |
| Lives in | a user-scope plugin each person installs | the playbook and the project's facts, plus a project-scope plugin that checks them |

### Signs a rule is guidance

- it hardcodes one project's facts: paths, labels, branch names, examples;
- it repeats text a doc already holds;
- it is a model judgment that raises false alarms;
- it was written after one incident and records no reason.

### Where each kind of thing lives

| Kind | Home |
| --- | --- |
| Workflow rules: issues, branches, commits, MRs, cleanup | the playbook skill, which a project adopts, and mr for MRs |
| A project's facts and deviations (base branch, issue number format, tracker) | the project repo's agent docs, changed through an MR |
| Rules a tool can check | a plugin, its refusals naming the playbook part that holds the rule |
| How Claude works with its user | the user's `~/.claude/CLAUDE.md` |
| Private facts (hosts, where tokens live) | memory |
| Short-lived state | the issue tracker |

Every rule lives where people can read it and see what it is for; memory holds only private facts.

### Enforcing for a team

- A code check may deny.
- A model judgment advises, or asks with an escape phrase that shows in the transcript.
- Every block names the rule, its reason and the fix, and points to the playbook part holding the rule.
- Each rule is checked in one mod only.
- Project facts come from the project's docs or a small config, with defaults that work anywhere.
- A rule works the moment a project enables its plugin, with no CI; CI may double-check later. Work done outside Claude Code goes unchecked, an accepted gap.

## Adding a rule

1. Name the incident: date, project, what broke, and the text rule it broke. With none, write the rule in the playbook, or in the project's docs when it is that project's alone, and stop.
2. Pick its kind, operator or project, and with it the plugin.
3. Check it in code when code can decide; a model judgment only advises or asks.
4. Head the check's module with the incident, as `mods/lean-tests/hooks/static-text.ts` does, and add its row to the ledger.

The rule is done when its module and its ledger row name the same incident. Adding, moving or removing a rule updates the ledger with the reason; fixes and tweaks stay out of this file.

## Ledger

Kind: **op** operator, **proj** project. Effect: **deny**; **hold**, the agent asks the user and any answer lets it through; **note**; **allow**; **auto**, the mod does it itself. An origin that is only a commit records no reason.

### git-gates

| Rule | Kind | Check | Effect | Origin |
| --- | --- | --- | --- | --- |
| Commit and push need the user's word in the current turn | op | code | deny | Before this repo: the agent committed before the user said so, and only a settings hook stopped it. Moved 2026-09-16, c488005 |
| Merge needs "merge" | op | code | deny | c488005. Its refusal gives the reason: merging is a deploy with no approval gate |
| Opening an MR needs pr, mr, pull request, merge request or ship | op | code | deny | 2026-10-20: opening one is outward-facing, yet needed no word |
| A push needs a word other than "commit" | op | code | deny | 2026-10-20, the user's call |
| A failed consent check blocks | op | code | deny | c488005 |
| Grants: a commit per task, asked once | op | regex | allow | c488005 |
| Consent outlives follow-ups, task reports and messages typed mid-turn | op | code | allow | 65a287a, ee5d625, 3a9bda1: each a denial after the user had said yes |
| A press on a lazy-reply button counts as the user's word; a prompt a mod sends without one does not | op | code | allow | 2026-12-22, the user's call: a press on "Merge" sent the message, but only typed text counted, so the merge would be refused and the answer typed after all. The engine marks a real press, which a mod cannot do itself |
| Deleting a branch on origin needs no word, unless it is an integration branch | op | code | allow | 2026-10-29, skills PR #11: removing its merged branch was refused as a push. GitHub's rebase merge had rewritten the commits, so the branch's head never sat in main and the earlier landed-only exemption did not apply. A delete ships nothing, on the user's call |
| "merge" re-pushes a branch rebased onto its moved base | op | code | allow | 2026-11-19, scanwow MR !433: the user said "merge", dev had moved, and the rebase's push was refused for want of "push". Merging needs that push, on the user's call |
| A permission given for a whole run lasts for the session, until "stop" or a no to any act; "merge" in it covers the commit, push and MR before it | op | code | allow | 2026-12-24, the scanwow converter programme: the user allowed the run's landings again and again in one evening, and each next MR was refused for want of a word in the latest message. The user's call |
| A protected branch is named to be pushed to | op | code | deny | c488005 |

### git-tidy

Split from git-gates on 2026-10-20; the origins are from git-gates' history.

| Rule | Kind | Check | Effect | Origin |
| --- | --- | --- | --- | --- |
| Fresh base before opening an MR | proj | code | deny | dfd41df |
| Conventional Commits subject | proj | code | deny | c488005 |
| No reviewer pre-answers ("no X changed") | proj | regex | note | c488005 |
| No Claude credit: Co-Authored-By trailer, "Generated with" line | proj | code | deny | a0ab38c |
| A body only for a subtle cause | proj | Haiku | note | The settings prompt hook, moved verbatim 2026-09-16, 4da7656 |

### lean-docs

| Rule | Kind | Check | Effect | Origin |
| --- | --- | --- | --- | --- |
| Will anyone read it again? | proj | Haiku | note | The settings prompt hook, moved verbatim 2026-09-16, 4da7656 |
| A doc line does not restate code | proj | code | note | 18129c5 |
| A turn adds little prose | proj | code | note | 18129c5 |

### lean-comments

| Rule | Kind | Check | Effect | Origin |
| --- | --- | --- | --- | --- |
| At most 3 comment lines per edit, no comment-heavy region | proj | code | note | 06830d8 |
| At most 3 new comment lines per file per turn | proj | code | note | 06830d8 |

### lean-scripts

| Rule | Kind | Check | Effect | Origin |
| --- | --- | --- | --- | --- |
| Could it be typed again on the spot? | proj | Haiku | note | The settings prompt hook, moved verbatim 2026-09-16, 4da7656 |

### lean-tests

| Rule | Kind | Check | Effect | Origin |
| --- | --- | --- | --- | --- |
| A UI test does not assert static copy | proj | code, Haiku | note | 2026-10-25: two copy changes on a home page each retyped their new strings into its test, which could fail only when the wording changed on purpose; 2026-10-26, the user's call |
