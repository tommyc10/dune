# Pause and pick up

A run should survive the end of a session, even one that stopped without warning. Its commits, its merge request and `handoff.md` are enough to carry on.

## Pause

When agents own the runs, tell each to hand back. Each updates its own `handoff.md`.

1. Commit work in progress on the run's branch with a `wip:` message, so nothing lives only in the working tree. Never push it without a yes.
2. Update `handoff.md` in the run's notes folder, or write one if the run was too small to have it: the goal, the ticket and its link, the folder, the port, the step you're on, what's done and proven (with the output and the SHA), what's next, open questions, and any agents still running.
3. Say the branch, the SHA, and the one line on what's next.

## Pick up

1. Find the run: `git branch --list 'dune/*'`, `git worktree list`, and the folders in `~/.dune/notes/<repo>/`. When the user didn't name one and several are open, list them and take the one worked on last.
2. Read `handoff.md`, then check it against what's really there: `git log` and `git status` in the run's folder, and whether the branch is pushed. Uncommitted changes in a run's folder are the last session's work: read them and keep what's good. When the note and git disagree, believe git. Without a note, the branch, its diff and the ticket tell you the goal.
3. If there's a merge request, read it, its pipeline and new threads with your tools. Things may have moved.
4. Trust the trail: don't redo finished work. Run the checks once, so you know the code is where the note says.
5. Say in one line where it stands, then carry on from the next step. Squash `wip:` commits before you ship, on your own branch only.
