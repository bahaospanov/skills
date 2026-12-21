---
"bahaospanov": patch
---

- **bahaospanov-skills**: `scripts/link-skills.sh` can run beside the plugin. It links every skill into `~/.agents/skills`, and into `~/.claude/skills` only the in-progress skills when the plugin is installed for the user, so no skill loads twice. Each run drops its links to skills that are gone. `--in-progress` is no longer needed.
