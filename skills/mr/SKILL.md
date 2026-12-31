---
name: mr
description: Opening an MR or PR and writing its description, from the rebase before pushing to the Summary, Evidence, Merge Danger and annotated screenshots. Use when gathering an MR's or PR's evidence, opening one, or writing or changing its description.
metadata:
  credits:
    - skill: pr
      author: Matt Pocock
      url: "https://github.com/mattpocock/skills/blob/main/skills/engineering/pr/SKILL.md"
    - skill: show-me
      author: Dex Horthy
      organisation: Humanlayer
      url: "https://github.com/humanlayer/skills/blob/main/plugins/show-me/skills/show-me/SKILL.md"
---

# Merge requests

An MR or PR targets the base and carries one branch's feature. The base and the project's other facts come from the playbook: call the Skill tool with "playbook" first when it is not loaded.

## Before pushing

Rebase onto the latest base, so the checks run against what the MR merges into, then run the checks of every app the branch touched; the project's docs name them. A branch already on origin goes up with `--force-with-lease`.

```sh
git fetch origin <base> && git rebase origin/<base>
```

## Description

Adapted from [mattpocock/skills `pr`](https://github.com/mattpocock/skills/blob/main/skills/engineering/pr/SKILL.md) (MIT); its Summary visuals come from Dex Horthy's [HumanLayer `show-me`](https://github.com/humanlayer/skills/blob/main/plugins/show-me/skills/show-me/SKILL.md) (MIT). See [CREDITS.md](CREDITS.md).

Use this template for the MR body:

```markdown
## Summary

<diagram, diff-sketch, or tree>

## Evidence

- **Before:** <screenshot/output/failing test run>
  **After:** <screenshot/output/passing test run>

## Merge Danger

**Door:** <one-way or two-way>

<optional: description>

**Blast Radius:** <one-word description>

<optional: potential ramifications of merge>
```

Skip all preambles and keep prose brief. Use the domain language of the project's `GLOSSARY.md`, where it has one. The issue number (`#90`) goes in the Summary's text. The description reads as the author's own and names no tool or model that wrote it.

### Summary

Pick the smallest view that makes the key point clear.

- Show logic or an algorithm as pseudocode:

```text
on(save)
  if content is unchanged
    return cached result
  write new content
  return fresh result
```

- Show runtime control flow as a call tree:

```text
submitForm
  createSession
    persistPrompt
    launchAgent
  navigateToSession
```

- Show UI structure as a component tree, including state and module boundaries that matter:

```text
<SessionPage> (apps/example/src/routes/session.tsx)
  useSessionEvents()
  <SessionToolbar>
    <RunSkillButton> (packages/ui)
```

- Show file responsibility or a broad refactor as a shallow file tree:

```text
src/
├── commands/       # parses user actions
├── sessions/       # owns session state
└── transport/      # sends API requests
```

- Show component interaction, control flow, or data flow with Mermaid:

```mermaid
sequenceDiagram
    participant User
    participant UI
    participant Daemon
    User->>UI: choose command
    UI->>Daemon: send expanded prompt
    Daemon-->>UI: stream result
```

- Use `diff` when the point is what changes and the surrounding shape already exists. Match the diff shape to the topic.

For a component change:

```diff
 <SessionPage>
   useSessionEvents()
   <SessionToolbar>
+    <RunSkillButton />
   <SessionTimeline>
+    <SkillResultCard />
```

For a file-layout change:

```diff
 src/
 ├── commands/
+│   └── show-me.ts       # expands the slash command
 ├── sessions/
-└── transport.ts
+└── transport/
+    ├── client.ts
+    └── stream.ts
```

For a call-tree or call-stack change:

```diff
 submitForm
   createSession
     persistPrompt
+    expandSkillMention
     launchAgent
-  navigateToSession
+  navigateToSession
+    subscribeToEvents
```

For a state or control-flow change:

```diff
 on(save)
-  write content
+  if content is unchanged
+    return cached result
+  write new content
+  invalidate cache
```

- Show the whole block when most of it is new, when omitted context would hide ownership or order, or when the reviewer needs a copyable target shape:

```ts
function expandSkill(command: string): string {
  const skillName = command.slice(1);
  return `use the ${skillName} skill`;
}
```

- Show a change to an API, meaning any contract code outside the change relies on (HTTP or GraphQL routes, an event's payload, a CLI, a library's exports), beside the screenshots it stands behind, and in an `### API changes` section that closes the Summary where no screenshot shows it. Read [API.md](API.md) before taking the shots, also for one new field: a shot and the answer beside it come from one run, and it says where each change stands, which parts it needs and how to get their facts from the running base and branch.

Place each visual next to the short text it supports. Keep only the calls, files, props, states, and boundaries the reviewer needs to see what the change does.

One visual may be enough, several may be needed; all of them rarely are. Use your judgement and don't overwhelm the reviewer.

### Evidence

Concrete evidence that the change works. Show a before and after.

Screenshots are S-tier: work that changes what a screen shows carries them, taken and marked as [Screenshots](#screenshots) says.
Where the API behind a screen changes too, the Evidence goes screen by screen instead of by Before and After bullets, each shot with the answer behind it, as [API.md](API.md#at-a-screen) says.
A change that lives in motion, such as a gesture, an animation or a new kind of modal, shows a GIF of it running, before and after.
A **figure** is for what screenshots and test runs leave untold: how something the work produces now looks (a document, an image, an email, a chart), when the reviewer would still have to imagine the difference. It goes above the test runs, made as [Figures](#figures) says. Where a screenshot, a test or a line of text already tells it, that is enough.
A screenshot, GIF or video of the bug that the user handed over opens the Evidence, as [Reported](#reported) says.

Execution-based evidence is A-tier: test results, console output. Show the exact test that now fails and passes, using pseudocode.

Gather it before writing the body:

1. Pick the test that pins the change: one the branch adds or changes, or a new one.
2. Run it against the base, from a worktree or a server on `origin/<base>`. Its failure is the Before.
3. Run it on the branch. Its pass is the After.

A change only a screen can show carries its screenshots in place of the test run. A change no test or screen can show, such as docs or config, shows the output that differs between the base and the branch.

A refactor that leaves every screen as it was argues from reasoning. Its Summary says in a few plain lines what moved and why. Its Evidence is the tests that now reach the moved code, and a benchmark of the path it touches, base against branch, where the project has one. That the screens still match is one line of text.

### Merge Danger

Describe whether it's a one-way or two-way door. You can walk back through two-way doors, but not one-way doors. An MR that is cheap to roll back is lower risk. Changes that involve destructive actions or hard-to-reverse decisions are one-way doors.

The blast radius is the potential impact or scope of the changes introduced by this MR. Consider all possibilities. Examples are layout shift, breakages for consumers, mobile responsiveness, etc.

## Screenshots

Work that changes what a screen shows carries screenshots in its Evidence: the real app running locally with seeded data, not component mocks, each with its viewport named. The before is the base's code on the same data as the after, never a deployed site, so the code is the only difference between them. The reviewer sees the change before merging; a diff is not a look at the thing. The same shots, by the asset URLs their upload gave, later go in the issue's How to test, the playbook's ISSUES part.

Shots live in the MR and its issue, outside the repository: they are taken in a scratch directory beyond the checkout and go up with `--attach` on `gh pr create|edit` and `gh issue create|edit`, so a video plays in the page and git history holds only code. The body file references each shot where it belongs, `![after](./<file>)` or `<img src="./<file>" width="32%">`, and the upload swaps in its asset URL. A video plays only from a reference alone in its paragraph, blank lines around it, and is a plain link anywhere else. On GitLab, the project uploads API (`POST /projects/:id/uploads`) returns the Markdown to place. The upload is done when the posted body holds no `./` reference.

A change a user walks through is told as a **storyboard**: one row per flow, read left to right, the before and then a frame for each state the user passes through, in order (typed, then saved; closed, then open, then picked). A state the reviewer would have to imagine is a missing frame. A second flow, such as a dialog behind another button, is a storyboard of its own under its own Evidence bullet, never one more frame of the first. A row's frames sit on one line of `<img src="…" width="32%">` tags (48% for two) and share one height, since the forge lines inline images up at their bottom edge. States that differ by what the API answered, not by what the user did, stand one under another instead, each with its answer ([API.md](API.md#at-a-screen)).

Every shot marks and explains what changed, so the reviewer reads it at a glance instead of comparing two pictures:

- an outline on the changed area: dashed red on the before, solid in an accent colour on the after; what a side leaves out is outlined too, on the empty place where it would stand
- a numbered marker, in the outline's colour, beside each element a note names, never over a label the reviewer must read; where the shots of a screen show the same elements, each keeps its number in all of them
- a band above the shot: a title in the outline's colour naming the side and where it ran (`BEFORE · main`, `AFTER · this branch`, a storyboard's frames numbered by state: `AFTER 1 · typed`, `AFTER 2 · saved`), then the numbered notes, one sentence each, saying what is wrong on the before and what changed on the after, in the project's domain words, quoting the page's own words where its language differs
- a label on the shot with the old or new value, for a change with no look of its own (an alt text, a heading's text or level)
- the shot cropped to the marks, with enough page around them to place them; changes far apart on one page are one shot of its parts, joined with a line between them

[ANNOTATING.md](ANNOTATING.md) does all of it in one ImageMagick call per shot, and levels a storyboard's frames.

Done when each mark sits on a change, every change the page shows has one, every state of each flow has its frame, and the notes tell the change to someone who reads nothing else.

## Figures

A test proves that an output changed; a figure shows the reviewer what the person or program receiving it gets. One figure per difference the rest of the Evidence leaves to imagine:

1. Take a real input, one the project's users would have, prepared the way production prepares it.
2. Run it through the code twice, on a worktree at `origin/<base>` and on the branch, with the same settings and environment, so the code is the only difference.
3. Cut the same area from both outputs, where the change shows, enlarged until it reads at a glance.
4. Lay them side by side, the before framed in red and the after in blue, each captioned with its side and where it ran (`BEFORE · main`, `AFTER · this branch`). Where the output should match something, such as its input or a design, that goes first, unframed.
5. Head the figure with what the output is and which input made it, then a sentence or two: what is wrong on the before, what that costs whoever receives it, and, where the change can be measured, the same number for both sides, taken over the whole output.

Show the output as it is, and, where that doesn't tell what its receiver meets, a second row with the same area in use. A row whose sides look alike at a glance is left out.

[ANNOTATING.md](ANNOTATING.md#a-figure) cuts, measures and lays out a figure with ImageMagick. Figures go up, and later into the issue's How to test, as the shots do ([Screenshots](#screenshots)).

Done when the Evidence leaves no difference to imagine, and each figure tells its own to someone who reads only it.

## Reported

A screenshot, GIF or video of the bug that the user handed over is their report. It goes in the issue's description and opens the Evidence as **Reported:**, above the Before and After. It goes as sent, with the user's own marks or none: marking is for the shots the work takes.

It goes up as the shots do ([Screenshots](#screenshots)), referenced as `![reported](./<file>)`.

A public repo shows it to anyone: before the upload, ask the user whether it goes as sent, cropped or blurred, or stays out. A private repo takes it as sent.

## Before posting

A body with a Mermaid view is rendered first: the forge draws the diagram in the reviewer's browser, and a block that doesn't parse shows an error in its place. mermaid-cli renders every block of the body file and exits non-zero on one that fails; its first run downloads a headless Chrome.

```sh
npx -y -p @mermaid-js/mermaid-cli mmdc -q -i <body.md> -o <scratch>/rendered.md
```

Its `Parse error on line N` counts from the block's first line. In message and note text, `;` ends the statement: write `,` or `<br/>`.

Done when it exits 0.

## After the merge

The playbook's CLEANUP part.
