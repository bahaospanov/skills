# Matt Pocock's skills v1.3.2

Copied from [mattpocock/skills v1.3.2](https://github.com/mattpocock/skills/tree/v1.3.2), commit `d1478fcb140d`, by `scripts/sync-mattpocock.mjs`, under his [LICENSE](LICENSE) (MIT). [VERSION](VERSION) pins the release: `npm run sync:mattpocock` copies it again, `-- <vX.Y.Z>` or `-- latest` moves the pin. Don't edit them here: the next sync overwrites every file.

Every skill in his engineering and productivity folders, except the ones a skill of this repo replaces: `pr` by `mr`; `setup-matt-pocock-skills` by `setup-skills`; `triage` by `playbook`. The skills are in `skills/`; each one's guide, in `docs/` as in his repo, says what it does and when to reach for it, and no skill reads them.

The guides are his word for word. In the skills, the sync's `REWRITES` change what would send an agent to a skill this repo replaces:

- every skill: points at `/setup-skills`, which writes the files his setup did
- [to-spec](skills/engineering/to-spec/SKILL.md): labels the spec from `docs/agents/triage-labels.md`, not with his `ready-for-agent`
- [to-tickets](skills/engineering/to-tickets/SKILL.md): labels the tickets from `docs/agents/triage-labels.md`, not with his `ready-for-agent`
- [ask-matt](skills/engineering/ask-matt/SKILL.md): sends a PR's description to `/mr`
- [ask-matt](skills/engineering/ask-matt/SKILL.md): drops the `/triage` on-ramp
- [ask-matt](skills/engineering/ask-matt/SKILL.md): drops `/triage` from the skills that run `/grilling`

## engineering

- [ask-matt](skills/engineering/ask-matt/SKILL.md): [guide](docs/engineering/ask-matt.md)
- [code-review](skills/engineering/code-review/SKILL.md): [guide](docs/engineering/code-review.md)
- [codebase-design](skills/engineering/codebase-design/SKILL.md): [guide](docs/engineering/codebase-design.md)
- [diagnosing-bugs](skills/engineering/diagnosing-bugs/SKILL.md): [guide](docs/engineering/diagnosing-bugs.md)
- [domain-modeling](skills/engineering/domain-modeling/SKILL.md): [guide](docs/engineering/domain-modeling.md)
- [grill-with-docs](skills/engineering/grill-with-docs/SKILL.md): [guide](docs/engineering/grill-with-docs.md)
- [implement](skills/engineering/implement/SKILL.md): [guide](docs/engineering/implement.md)
- [implement-spec](skills/engineering/implement-spec/SKILL.md): [guide](docs/engineering/implement-spec.md)
- [improve-codebase-architecture](skills/engineering/improve-codebase-architecture/SKILL.md): [guide](docs/engineering/improve-codebase-architecture.md)
- [prototype](skills/engineering/prototype/SKILL.md): [guide](docs/engineering/prototype.md)
- [research](skills/engineering/research/SKILL.md): [guide](docs/engineering/research.md)
- [retro](skills/engineering/retro/SKILL.md): [guide](docs/engineering/retro.md)
- [tdd](skills/engineering/tdd/SKILL.md): [guide](docs/engineering/tdd.md)
- [to-spec](skills/engineering/to-spec/SKILL.md): [guide](docs/engineering/to-spec.md)
- [to-tickets](skills/engineering/to-tickets/SKILL.md): [guide](docs/engineering/to-tickets.md)
- [wayfinder](skills/engineering/wayfinder/SKILL.md): [guide](docs/engineering/wayfinder.md)
- [wizard](skills/engineering/wizard/SKILL.md): [guide](docs/engineering/wizard.md)

## productivity

- [grill-me](skills/productivity/grill-me/SKILL.md): [guide](docs/productivity/grill-me.md)
- [grilling](skills/productivity/grilling/SKILL.md): [guide](docs/productivity/grilling.md)
- [handoff](skills/productivity/handoff/SKILL.md): [guide](docs/productivity/handoff.md)
- [teach](skills/productivity/teach/SKILL.md): [guide](docs/productivity/teach.md)
- [to-questionnaire](skills/productivity/to-questionnaire/SKILL.md): [guide](docs/productivity/to-questionnaire.md)
- [wait-what](skills/productivity/wait-what/SKILL.md): [guide](docs/productivity/wait-what.md)
- [writing-for-agents](skills/productivity/writing-for-agents/SKILL.md): [guide](docs/productivity/writing-for-agents.md)
