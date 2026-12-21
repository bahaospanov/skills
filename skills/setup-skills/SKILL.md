---
name: setup-skills
description: Set up a repo for the skills, the playbook's and Matt Pocock's: write its issue tracker doc, domain doc layout and label vocabulary, replace the instructions other setups left, and bring the tracker's labels in line.
disable-model-invocation: true
metadata:
  credits:
    - skill: setup-matt-pocock-skills
      author: Matt Pocock
      url: "https://github.com/mattpocock/skills/blob/main/skills/engineering/setup-matt-pocock-skills/SKILL.md"
---

# Setup skills

Write the three files the skills read in a project, each named in its `## Agent skills` block:

| File | Holds | Read by |
| --- | --- | --- |
| `docs/agents/issue-tracker.md` | where issues live, and the recipes to reach them | the playbook, and Matt Pocock's to-spec, to-tickets, implement, implement-spec, code-review and wayfinder, which look up its sections by name |
| `docs/agents/domain.md` | where `GLOSSARY.md` and the ADRs live, and how to read them | any skill exploring the code |
| `docs/agents/triage-labels.md` | the label vocabulary: the base set the playbook's issue lifecycle sets, the labels skills own, the recipes that list and relabel by them, and the project's own labels | the playbook, release, and any skill creating or labelling an issue |

Each file is the one source on its subject: instructions other documents or setups left on it, such as `setup-matt-pocock-skills`' five triage roles and the recipes using them, are replaced or removed.

Adapted from Matt Pocock's [`setup-matt-pocock-skills`](https://github.com/mattpocock/skills/blob/main/skills/engineering/setup-matt-pocock-skills/SKILL.md) (MIT): explore, present, confirm, then write. Its templates: [ISSUE-TRACKER-GITHUB.md](ISSUE-TRACKER-GITHUB.md), [ISSUE-TRACKER-GITLAB.md](ISSUE-TRACKER-GITLAB.md), [ISSUE-TRACKER-LOCAL.md](ISSUE-TRACKER-LOCAL.md), [DOMAIN.md](DOMAIN.md) and [TRIAGE-LABELS.md](TRIAGE-LABELS.md).

## 1. Explore

- The tracker: `git remote -v` names GitHub, GitLab (gitlab.com or self-hosted) or neither, and `.scratch/` is a local-markdown tracker in use. An existing `docs/agents/issue-tracker.md` is the project's: its recipes stay, and the sections its template has and it lacks are listed.
- The domain docs: `GLOSSARY.md` or `GLOSSARY-MAP.md` at the root, the legacy `CONTEXT.md` and `CONTEXT-MAP.md`, `docs/adr/` and `src/*/docs/adr/`, and monorepo signals: `pnpm-workspace.yaml`, a `workspaces` field in `package.json`, a populated `packages/*`.
- The `## Agent skills` block in CLAUDE.md, else AGENTS.md, and what each of its sub-blocks points at.
- Every tracker label with its colour, description and counts: GitLab `GET labels?with_counts=true&per_page=100`, GitHub `gh label list --json name,color,description --limit 200`.
- How each one is used: the issues carrying it, and on GitLab each issue's `resource_label_events`: who adds it, at which stage, what it replaces.
- `docs/agents/triage-labels.md`: a Project labels section this skill wrote earlier is the project's; anything else in the file came from another setup.
- Every other label instruction in CLAUDE.md, AGENTS.md and `docs/agents/`: the `### Triage labels` block, label strings in recipes, flags read by a skill that brings its own vocabulary (`triage`'s "PRs as a request surface"), install lines for that skill.

Done when the tracker and the domain layout are known, every tracker label has its count, who sets it and at which stage, and every label instruction outside the label file is listed.

## 2. Present and ask

Take the parts in order, one answer each, every group led by the recommendation, so the user accepts it in a word.

**Tracker.** The remote's forge: GitHub, else GitLab, else local markdown; another tracker, such as Jira or Linear, the user describes in a paragraph. A GitHub or GitLab tracker needs its repo reachable: done when `gh repo view` or `glab repo view` prints it from this directory. For an existing file, the sections it lacks.

**Domain docs.** Single context, one `GLOSSARY.md` and `docs/adr/` at the root, without asking; multi-context only when exploration found monorepo signals. A legacy `CONTEXT.md` or `CONTEXT-MAP.md` is offered a `git mv` to its `GLOSSARY` name.

**Labels.** Sort every tracker label into one group:

- **base**: a base or skill label's name, used as the file means it
- **override**: a base label's name the project means differently, or in a colour it keeps
- **project**: the project's own, its meaning and when it is set read from how issues use it
- **drop**: a duplicate, unused, or from another vocabulary, with the issues it is on and the label each moves to

Then the base and skill labels the tracker lacks, then each label instruction outside the file. A recipe keeps its mechanics and loses its labels: one that sets them takes `$LABELS` and points at the file, one that lists or relabels by a label gives way to the file's Recipes. Any other instruction is rewritten to these labels or removed with whatever reads it.

Done when the user has answered for the tracker, the layout, every label and every instruction.

## 3. Confirm

Show the drafts and let the user edit them: the three files, every edit outside them, and the block

```markdown
## Agent skills

### Issue tracker

<Where issues live, in one line>. Read `docs/agents/issue-tracker.md` before creating, reading, editing or closing an issue.

### Domain docs

<Single-context or multi-context>. See `docs/agents/domain.md`.

### Triage labels

Base set from `/setup-skills`, plus <its labels, or "nothing of its own">. Read `docs/agents/triage-labels.md` before creating, triaging or relabelling an issue, and when merged work reaches dev or production.
```

## 4. Write

- **`docs/agents/issue-tracker.md`**: the tracker's template with its repo filled in; another tracker's written from the user's description under the template's section names. An existing file keeps its recipes and gains the sections it lacks, written in its own recipes' terms.
- **`docs/agents/domain.md`**: [DOMAIN.md](DOMAIN.md), its layout cut to the one chosen.
- **`docs/agents/triage-labels.md`**: [TRIAGE-LABELS.md](TRIAGE-LABELS.md) as it stands above **Project labels**, over whatever was there, keeping only the tracker's Recipes block with its variables named as the tracker recipes name them, then the Project labels section kept from the existing file, else the project and override rows from step 2.
- The block: its three sub-blocks replace those of the same names under `## Agent skills` in CLAUDE.md, else AGENTS.md, and the rest of the file stays; with neither file, ask which to create.
- Every instruction outside the files, rewritten or removed as agreed. The `triage` skill reads the label file for five roles it no longer holds, so its install lines and flags go too.

## 5. Provision

- Every base, skill and project label: created when missing, its colour and description set where they differ. The description is the Meaning column.
- Every drop: its issues move to their new label first, then the label is deleted. Deleting strips it from every issue, so it waits for the user's yes.

| Need | GitLab REST | GitHub `gh` |
| --- | --- | --- |
| create | `POST labels` with `name`, `color`, `description` | `gh label create <name> --color <hex, no #> --description … --force` |
| update | `PUT labels/<url-encoded name>` with `color`, `description`; a `POST` of an existing name returns `409` | the same `--force` create |
| move an issue | `PUT issues/<iid>` with `add_labels`, `remove_labels` | `gh issue edit <n> --add-label … --remove-label …` |
| delete | `DELETE labels/<url-encoded name>` | `gh label delete <name> --yes` |

Done when the tracker holds the base set, the skill labels and the project's rows, each with its colour and description, and each list recipe in the label file, run read-only, returns the open issues its labels pick out.

## 6. Report

Tell the user what was created, updated, moved and deleted, the issues each deleted label was on, and the files written and edited. Re-running `/setup-matt-pocock-skills`, from his own install, writes his files back over these; this skill runs again after it, and re-running it any time refreshes the templates' parts and keeps the project's recipes and Project labels.
