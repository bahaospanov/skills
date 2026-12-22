# bahaospanov/skills

Two kinds of plugin share this repo and its marketplace (`.claude-plugin/marketplace.json`):

- **mods**: a folder each under `mods/` (`mods/git-gates/`, …) with its own `.claude-plugin/plugin.json`. Building and checking them: README, "Develop" and "Check".
- **skills**: `skills/<name>/`, shipped together as one plugin, `bahaospanov-skills`, whose manifest is the root `.claude-plugin/plugin.json`.

## General rules

What ships here runs in any project. The case that prompts a change is only its reference: write the principle it shows, keep the case's names, formats and numbers in the PR, and take examples from another domain. Done when someone who never saw the case can apply the rule to theirs.

## Mods

- Adding, changing or removing a mod's rule: [STORY.md](STORY.md) holds the tests it passes first and the ledger row it updates.

## Skills

- A skill folder holds `SKILL.md`, reference files named in UPPERCASE (`REWRITE.md`), and `agents/openai.yaml` (Codex picker metadata).
- Invocation, kept the same in Claude Code and Codex: [.agents/invocation.md](.agents/invocation.md).
- Every skill is listed in the root manifest and in the README under **User-invoked** or **Model-invoked**, its name linked to its SKILL file. Run `claude plugin validate .` after touching a manifest; its one warning, that this CLAUDE.md is not plugin context, is expected.
- An unfinished skill sits in `skills/in-progress/<name>/` instead, listed only in [skills/in-progress/README.md](skills/in-progress/README.md): no manifest entry, README line or changeset, so a release neither ships nor announces it. It graduates by moving to `skills/<name>/` and gaining all three.
- Matt Pocock's skills sit in `skills/mattpocock/skills/<category>/<name>/`, in the same plugin, and their guides in `skills/mattpocock/docs/<category>/`, as in his repo. That folder is written only by `npm run sync:mattpocock` (the release its `VERSION` pins; `-- <vX.Y.Z>` or `-- latest` moves the pin): it copies every skill in his `CATEGORIES` folders except the ones its `REPLACED` names, with each one's guide, and rewrites their manifest entries and that folder's README, which lists them in place of the top-level README. A skill here that replaces one of his adds it to `REPLACED`, and each line of his skills that sends an agent to a replaced skill gets an entry in `REWRITES`, which the sync applies to the skills, not the guides. A sync fails rather than drop a copied skill the release no longer has, or skip a rewrite whose text the release no longer holds; deleting its folder first lets a skill go. Never edit his files here: the next sync overwrites them.

## Unreleased work

Users install from GitHub `main`: a fresh install copies its latest commit, an existing one updates only when `version` changes. Keep unfinished work in local commits or on a branch; push to `main` only with a release.

- Claude Code on the maintainer's machine runs this checkout: the `bahaospanov` marketplace is added from the folder (`claude plugin marketplace add <path to this checkout>`, then `claude plugin install <plugin>@bahaospanov` for each), so edits load on `/reload-plugins` or the next session, with no release.
- `scripts/link-skills.sh` symlinks every skill into `~/.agents/skills`, which Codex reads, and into `~/.claude/skills`, which Claude Code reads. With the `bahaospanov-skills` plugin installed for the user, `~/.claude/skills` gets only the in-progress skills, since the plugin brings the rest. Each run first drops its links into `skills/`, so a removed skill leaves none dangling. Rerun it after a skill is added, removed or moved.

## Releasing

Every plugin shares one version, lockstep, managed by changesets.

- Every change ships with a changeset: `.changeset/<slug>.md`, frontmatter `"bahaospanov": patch | minor | major`, then one line per plugin it touches (`- **git-gates**: …`). Write the file directly; `npx changeset` asks interactively.
- "Release" means: `npm run version` (bumps, writes `CHANGELOG.md`, syncs every manifest), commit `chore: release vX.Y.Z`, push straight to `main` (no PR), `git tag -a vX.Y.Z -m vX.Y.Z`, push the tag, then `gh release create vX.Y.Z --title vX.Y.Z` with that version's `CHANGELOG.md` section as notes.
- `<name>--vX` tags and releases are from before 1.0.0, history only.
