# Prototype

A prototype, or proof of concept, answers one question by working: can this be done, and roughly how. Speed beats polish, but every shortcut gets written down, so whoever takes it to production knows what's real.

1. Write the question it answers and what "it works" looks like: a demo someone can run, with an input and the output they should see.
2. Start a run named `poc-<question>` in its own worktree. When the question is which design to pick, build each one behind a switch and label them, so they can be compared side by side. In a new folder with no repo yet, `git init` one first.
3. Start `journal.md` in the run's notes folder:

   ```markdown
   # PoC: <question>

   ## Run it
   <the commands to start it and see it work>

   ## Shortcuts
   - <what was faked, hardcoded, skipped or stubbed> · production needs: <what>

   ## Decisions
   - <choice> · because <why> · alternative: <what else>

   ## Findings
   - <what you learned that answers the question, with evidence>
   ```

4. Build in small steps, through an agent or yourself. After each step, run it, and add to the journal every shortcut taken and every decision made, with what production will need. A shortcut not in the journal is a bug in the proof of concept.
5. Done when the demo runs end to end. Run it from a clean start the way `## Run it` says, and quote what it printed.
6. Report the answer to the question, the demo command, and the journal's path. Say plainly that the code is throwaway: the real build is a [feature](feature.md) run. Commit the code on its branch. Offer to turn the journal's "production needs" into tickets: that's the [intake](intake.md) route, with the journal as the source.

Nothing outward without a yes: pushing the proof of concept or opening a merge request is asked for, as always.
