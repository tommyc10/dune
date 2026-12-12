# Hillclimb

Run to a number: a score, a pass count, a size, a time. Climb one step at a time and keep only steps that go up.

1. Get from the user, or the ticket, three things: the command that prints the number, which way is better, and the target. Write them at the top of `climb.tsv` in the run's notes folder.
2. Run the command on the base. That's row 0.
3. Each step: one idea, one change, through an agent with the job **write**, or yourself if it's small. Run the command. Append a row to `climb.tsv`: the step, the idea, the number, kept or reverted.
4. Keep the change (commit it) only if the number moved the right way and the tests still pass. Otherwise revert it.
5. Stop at the target, or after three steps in a row that didn't move it. Then the premise rule applies: name why the last ideas failed before trying a different kind of idea.
6. Never game the number: no special-casing the inputs it measures, no editing the command or its data. If the measure itself is wrong, stop and say so.
7. Ship the kept steps as a normal run. The merge request has the table.
