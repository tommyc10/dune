---
name: interrogate
description: "Have helpers on different models try to break a change or a design, and keep only what a run proves. Fixes nothing. Use for /dune:interrogate, \"tear this apart\", \"stress test this\", \"what am I missing\", or when a dune run's design is disputed."
---

# Dune interrogate

1. **Frame.** The scope is what the user named, or the branch's diff from its base, uncommitted changes included. Say what the change is meant to do, from the ticket, the commits and the user's words. Ask if that isn't clear.
2. **Send them out.** Two helpers on different models, in one message and in the background: two `dune:dune-agent` helpers, one writer and one reviewer, as the way skill's Helpers section picks them from `~/.dune/models.md` (different models when you can), both with the job **attack**. Each gets its own detached worktree of the same commit, the scope, what it's meant to do, and this:

   > Break this change. Prove each finding by running the real code: a failing test, a script, or output that shows the wrong behaviour. For a design, run a prototype or probe the code as it is today. Report a title, the exact command, what it printed, and what it should have printed. Leave out anything you didn't run, including style, naming and "might be a problem later". Finding nothing is a fine result.

3. **Check.** Run each finding's command yourself. Keep it when it fails and the failure breaks what the change is for. Merge the ones that share a cause. Remove the worktrees you made.

**Reply:** what the change is for, then each proven finding with its command, its output, and what it breaks. Say "nothing proven" when nothing survives. Then how many you dropped, and why. In a run, send the proven ones back as **fix**.

To hunt for bugs in code nobody just changed, use [bounty](../bounty/SKILL.md).
