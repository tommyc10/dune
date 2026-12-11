# Investigation

A question, not a change. Nothing ships.

1. Write the question as something evidence can answer: "is search slow because of the query or the render?", not "look at search".
2. `dune start --worktree` so experiments stay out of your checkout. Gather evidence: measure, trace, run experiments. Throwaway code is fine; commit nothing that matters.
3. Answer with the evidence first: the numbers, the trace, the experiment's output. Say what you measured and what could make it wrong.
4. Say what you'd do next, as a ticket someone could run, in the [tickets](../../tickets/SKILL.md) format.
5. `dune log <id> done <one-line answer>`, then `dune clean <id>`.
