---
"bahaospanov": patch
---

- **bahaospanov-skills**: the playbook's cleanup fast-forwards the local base right after the merge instead of once the pipeline passed, fetches first, and runs in the checkout that holds the base. Before, a running or failed pipeline left the base behind, and without the fetch the merge could answer "Already up to date" on a stale base.
