---
name: figure-it-out
description: "Design the workflow when no dune playbook fits: a large migration, an ambitious change with many parts, or work someone reviews after stepping away. Use for /dune:figure-it-out or \"figure it out\"."
---

# Dune figure it out

When no playbook fits, write one first. Copy these into your todo list, and read [the principles](../run/principles.md).

1. **Frame.** Read the code before you commit to anything. Then state done as something you can check, the rough size, what's in the way, and how careful to be. Anything hard to undo, or that many people depend on, gets more checks. Show this to the user once before a run of several hours, and start on what you can undo while you wait.
2. **Design the steps.** Split the work into pieces that can each land alone, with the riskiest unknown first. Build the check before the work and record today's result, so every later result reads as old against new. Run [architect](../architect/SKILL.md) for the decisions that are hard to undo. Parallel pieces each get their own worktree. Write the list down: that's the plan the user reviews.
3. **Run it as experiments.** For each piece: what you expect, the smallest change, the result on the real thing. Keep it if it helped and revert it if it didn't. The verdict is proven, not proven, or inconclusive, and inconclusive is not a pass. When something passes too easily, suspect the check.
4. **Keep the trail** with [show-me-your-work](../show-me-your-work/SKILL.md), a row as each piece lands.
5. **Check the whole** against step 1 on the real product, then [open the merge request](../run/playbooks/open-an-mr.md). Turn any correction you made twice into a test, a lint or a script.

**Reply:** the workflow you designed, how careful you were and why, where the trail is, what's proven, and what's open.
