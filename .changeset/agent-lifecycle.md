---
"bahaospanov": minor
---

- **agent-lifecycle**: new mod, split from traffic-light: a Herdr subtask's pane closes a minute after its work is merged or pushed and the pipeline passed. Install `agent-lifecycle@bahaospanov` to keep that; traffic-light comes with it. `/keep-open` replaces `/traffic-light keep-open`.
- **traffic-light**: no longer closes panes. The light also rechecks every 30 seconds while red once the turn has ended, so work another session commits, merges or cleans up turns it green.
- **bahaospanov-skills**: the playbook's Herdr subtask closes its pane with agent-lifecycle.
