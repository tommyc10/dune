# Investigation

A question, not a change. Nothing ships.

1. Write the question as something evidence can answer: "is search slow because of the query or the render?", not "look at search".
2. Run experiments in a throwaway worktree: `git worktree add --detach ~/.dune/worktrees/<repo>/<question> HEAD`. A question that reading answers needs none. Measure, trace, run experiments; commit nothing that matters.
3. Answer with the evidence first: the numbers, the trace, the experiment's output. Say what you measured and what could make it wrong.
4. Say what you'd do next, as a ticket someone could run, in the [tickets](../../tickets/SKILL.md) format.
5. Remove the worktree. Here `git worktree remove --force` is fine on the one you made.
