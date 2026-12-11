# Pause and pick up

A run should survive the end of a session. Everything needed to pick it up lives in the run folder.

## Pause

When build helpers carry the runs, tell each to hand back. Each writes its own `pickup.md`.

1. Commit work in progress on the run's branch with a `wip:` message, so nothing lives only in the working tree.
2. Write `runs/<id>/pickup.md`: the goal, which step of the run you're on, what's done and proven (with the output), what's next, open questions, and any agents still running.
3. `dune log <id> paused <one line on what's next>`.

## Pick up

1. `dune status` to find the run. Read `run.json`, `ticket.md`, `log.tsv`, `pickup.md` and `git log` on its branch.
2. If there's a merge request, read it, its pipeline and new threads with your tools. Things may have moved.
3. Check the code is where `pickup.md` says: run the gates once.
4. `dune log <id> resumed`, then carry on from the next step.
