---
"bahaospanov": minor
---

- **bahaospanov-skills**: `setup-triage-labels` becomes `setup-skills`, the full replacement for Matt Pocock's `setup-matt-pocock-skills`. Besides the labels it writes `docs/agents/issue-tracker.md` for GitHub, GitLab or local markdown, with the sections his to-spec, to-tickets, implement-spec, code-review and wayfinder look up, and `docs/agents/domain.md`. The label file gains wayfinder's labels, so a re-run no longer drops them. The sync rewrites his skills' lines that sent an agent to `/setup-matt-pocock-skills`, `ready-for-agent`, `/pr` or `/triage`, and fails when his next release changes one of them.
