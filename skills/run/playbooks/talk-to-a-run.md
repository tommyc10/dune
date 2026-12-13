# Talk to a run

The user asks about a run ("where's the export fix?", "why did you change the parser?"), about all of them ("where are we?", "is it pushed?"), or wants to steer one ("skip the UI part", "use the existing client").

1. Look, don't remember. The open runs are the `dune/*` branches: `git branch --list 'dune/*'` and `git worktree list`. For each one asked about, read `git status` in its folder, its last commit, whether `origin` has that commit, its merge request and pipeline with your tools, and its `handoff.md` for the rest.
2. Answer in this order: what's done, whether it's pushed and merged, what's happening now, and what's waiting on the user. One line per run, in plain words, with the branch and SHA. Use what git and the site say, not what the note says, when they differ.
3. Steering becomes a step in the run. Restate what changes in one line, write it in `handoff.md`, and carry on from the step it affects. When an agent owns the run, send it the steer: the owner does the work. A change that grows the ticket's scope becomes a follow-up ticket instead, unless the user says otherwise.
4. Outward steps still need a yes, unless the run is in punch it mode.
