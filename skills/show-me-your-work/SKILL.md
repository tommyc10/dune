---
name: show-me-your-work
description: "Keep a short log of the decisions in a long or unattended run, with the evidence for each, so a person can check it afterwards. Use for /dune:show-me-your-work, and in dune's autonomous and multi-part runs."
---

# Dune show me your work

One file, `decisions.tsv`, in the run's notes folder. One row per decision, tab-separated, one line per cell:

```
when	step	what	why	evidence	result
```

- **what** and **why**: plain words, as you'd tell a teammate.
- **evidence**: something to open, such as a commit SHA, a `file:line`, a merge request or an output file. Never a paragraph.
- **result**: `tests pass`, `reverted`, `inconclusive`, `open`.

Log the forks you chose, each finished piece with its check, each revert and what caused it, and each blocker. Skip the obvious. In a loop, one row per round. Only add rows. A wrong call gets a new row that corrects it.

Before you hand back:

1. Walk the log against what you really did. Every row is real, every piece of evidence opens and shows what the row says, and no big decision is missing.
2. Give one `dune:agent` the job **attack** on the log and the diff, on a different model from the one that wrote the commit (`opus` when `sonnet` wrote it): claims with weak evidence, checks that were skipped, choices that look risky now.

Keep the log out of the repository, unless a reviewer needs it to trust the change.

**Reply:** where the log is, then **Attention**: what that check flagged, with the rows, or "no flags", and the model that checked.
