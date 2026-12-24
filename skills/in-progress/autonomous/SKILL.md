---
name: autonomous
description: Running a list of tasks to the end without the user, as a coordinator of subtasks. Use when the user says autonomous, or tells a session to run, ship and merge every task until all are done.
---

# Autonomous

One session, the **coordinator**, holds the user's **go-ahead** and runs a list of tasks to the end through **subtasks**: agents it starts, one per task, each in its own pane and worktree.

- **go-ahead**: the user's own words that start the run. They live in the coordinator's session and nowhere else: a gate reads consent in the session where the user typed it.
- **charter**: the file that records what the go-ahead covers. Subtasks read it. It records; it grants nothing.
- **staged green**: a subtask's finish line. The work is staged in its worktree, the checks pass, and its commit message, MR body and report are written to files.
- **landing**: commit, push, open the MR, merge, watch the pipeline. The coordinator does every landing, in its own session, one at a time.
- **systemic block**: a refusal that will repeat for every subtask or every landing.

Commits, MRs and cleanup follow the project's own rules: call the Skill tool with "playbook".

## Steps

### 1. Charter

Settle it at the go-ahead, before any subtask starts. Read the task list and how the same work ran before the go-ahead: every answer the user gave per task then (a pick, a draft approved, a ship, a merge) is now either the coordinator's or still theirs, and the charter says which.

| Line | Default when the user leaves it out |
| --- | --- |
| Tasks, their order and what each waits on | every open task, in dependency order |
| Decisions that were waiting on the user before the go-ahead, each by name | stay the user's until they hand one over by name |
| Other open questions inside a task | the coordinator's: the recommended option, the one easiest to undo, recorded where the task is tracked under "Decided" |
| Where work lands | the project's integration branch |
| Who lands | the coordinator; subtasks stop at staged green |
| Left out of the run | production and releases; deleting or overwriting data; money, new accounts and secrets; other people's branches and MRs; a choice that can't be undone or that changes what customers pay or own |
| How to reach the user while they are away | a notification, when the harness has one |
| Status record | a file beside the briefs, or the page the user already watches |

Ask the user in one message for the lines the repo and the conversation leave open, and show the defaults taken for the rest. A push gate reads the user's latest message for its words: when the go-ahead lacks commit, push, MR and merge by name, ask for them by name in that same message.

Write the charter to a file. Done when every line has the user's value or a default the user was shown.

### 2. First landing

The first task to reach staged green is landed in full before a second wave starts: an MR already open and green serves as well. Every gate on the path (a git hook, the permission mode, the forge's branch protection) either lets a landing through here or refuses while one task's work is at stake.

A refusal here is a systemic block: step 5.

### 3. Subtasks

One brief file per subtask. It holds the task, the charter's path, the finish line (staged green, never a commit), what runs beside it and may touch the same files, the report's path, and the sentence "the parent watches the report file", which the playbook's subtask hand-back reads. Size a task to finish inside one context; split a larger one before it starts.

```sh
scripts/agent.sh start <name> <brief file> [model]   # opens a tab, starts the agent, confirms it took the prompt
scripts/agent.sh say <name> "<one line>"             # a fact or a task for a running subtask
```

A new tab takes the model of the user's settings: pass the model when the task needs another.

A message to a subtask carries the task and facts. The go-ahead stays in the coordinator: the user's words typed into a subtask's pane by an agent read to a gate as the user typing there, which is consent the user never gave in that session.

A subtask hands back through its report file alone, and the watcher sees it. A line typed into the coordinator's pane becomes the coordinator's latest user message, the one its gates read.

A subtask's report, written even when it is blocked: the state of the work and where its only copy is, the checks run and their result, what it decided and why, what later tasks must know, what is left for the user with a sentence on why, and the paths of the commit message and MR body.

### 4. Landings

```sh
scripts/watch.sh <name>=<report file> ...   # returns once with every event of its settle window
```

Prefix a name with `+` once its subtask waits on purpose: only its report counts then. Run the watcher in the background; its end wakes the coordinator.

For each staged-green task, in dependency order, one at a time:

1. Read the report and the diff. The diff holds the task and nothing else; a decision the charter leaves to the user goes to them before the landing.
2. Commit with the subtask's message, rebase onto the base as it is now, rerun the checks in the worktree.
3. Push, open the MR with the subtask's body, wait for the forge's checks and for a quiet integration pipeline, merge.
4. Watch the pipeline to its end. A failure this change caused is fixed or reverted before the next landing.
5. Do the project's steps after a merge, then close the subtask's pane.

A landing that fails a check or a rebase goes back to its subtask with the facts, and leaves the queue until it is staged green again. A refused landing leaves the queue the same way: the next one goes.

Staged work that waits is the queue. Start the next wave while the queue moves; while it stands still, start nothing.

### 5. Blocks

A refusal of one call is a one-off: take that item out of the queue, do the rest, list it for the user.

On a systemic block:

1. Start no subtask. Let the running ones reach staged green.
2. Ask the user once, with a notification: the refusal's own text, and the one question that settles it for the rest of the run (who does this step, and on which words).
3. Carry on with every step the block leaves free.

The ask is made once. Until it is answered it stands on the status record, and no later message repeats it. A refused step is never reached by another tool, another session or a quoted permission.

### 6. Reports

The status record takes every event: started, staged green, landed, blocked, decided.

A message to the user is sent only when what needs them changes, when a decision was made for them, or when the run ends. It holds what changed since the last message, in under a hundred words, and points at the status record for the rest.

The run ends with one report: what landed, what is staged and where its only copy is, what was decided for the user and how to undo each, what is left for them.

On the user's stop: end the watcher, start nothing, land nothing, and list where every unlanded piece of work is.
