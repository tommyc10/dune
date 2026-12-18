---
name: verify
description: "Prove one commit someone else wrote, with helpers that didn't write it: run the checks, use the real thing, read the diff. Use for /dune:verify, \"verify this\", \"full check\", and on each run when several go at once."
---

# Dune verify

A verdict says one commit does what its ticket claims, from someone who didn't write it: `PASS <sha>` or `CHANGES <sha>`. New behaviour needs a new verdict; a plain rebase keeps it (`git range-diff` shows no change).

1. **Send one helper** (`dune:dune-agent`, as a reviewer (the reviewers line in `~/.dune/models.md`), never the one that wrote the commit) with the job **verify**, the commit, the acceptance criteria and a port. It:
   - reruns the checks the way CI runs them;
   - uses the real thing from outside the code (browser, curl, shell), following the repository's `verify-<app>` skill when there is one;
   - reads the whole diff and what it touches, for tests weakened to pass, inputs nobody pictured and behaviour nobody asked for.
2. **More than one** only when the user says "full check" or a helper found something it couldn't pin down. Split by surface (page, API, CLI), one message, two at most unless the user or the repository's instructions say more.
3. **Judge.** Read each report and run each finding's command yourself. Only three things block: a failing check, a bug a user would hit, and a doc the change made wrong. A problem the base already has doesn't block, unless the change copies it or newly reaches it. A check nobody ran is a gap, and a gap is not a pass.
4. **Close it.** Check that `git rev-parse <branch>` still prints the SHA. Write the verdict in the run's `handoff.md`. Send what you could show back as **fix**. A small fix gets one helper again, and a wording change gets none.

**Reply:** the verdict with its SHA, what was run and what it printed, the findings with their commands, and the gaps. When the repository has no verification skill, or a step in it no longer works, offer [verify-setup](../verify-setup/SKILL.md). Don't add one unasked.
