# Hillclimb

**You own the number and the honesty of the experiment.** One change, one measurement, keep it or revert it.

1. Start the run. Find a case that shows the user's complaint. Fix the metric, which way is better, and when to stop: a target plus a minimum number of tries, so one lucky win doesn't end it. Use the user's numbers when they gave them.
2. Build one command that prints the number, and prove it can tell a good case from a bad one. Vet it with [benchmark-checklist](../../benchmark-checklist/SKILL.md), then freeze it. Record the baseline, and a green run of the tests that must keep passing.
3. Keep `climb.tsv` in the run's notes folder, one row per try: the idea, before, after, tests, kept or reverted. Read it before each try.
4. Each try names how it will help ("load X later, because it blocks the first paint"), not "try caching". Give it to an agent with the job **write**. Independent ideas can go in parallel, each in its own worktree.
5. Measure, and run the tests. Commit it only if the number moved past the noise and the tests pass. Otherwise revert all of it. Log the row either way.
6. When several in a row fail, change the kind of idea, combine near misses, or read the code again. A plateau isn't the end.
7. Stop when the target is met, or when what's left isn't worth its cost. Never move the target, special-case the measured input, or edit the command. If the measure is wrong, stop and say so.
8. [Open the merge request](open-an-mr.md), one commit per kept change.

**Reply:** the metric, baseline to final, tries kept and reverted, each kept change in a line, and the best idea left.
