# Several runs at once

**You own the verdicts, never the runs.** One owner carries each ticket from start to merge request, and nothing ships until someone who didn't write it has proven it. This chat then holds one short report per run instead of everyone's diffs.

1. **Line them up.** One ticket, one branch, one merge request. Run them in parallel off the base, never stacked. A ticket that needs another waits for it. With two or three small tickets, skip the owners: give each its own **write** helper, then read and prove each one yourself. Steps 3 and 4 are for when there's too much to read here.
2. **Make the folders.** Create every branch and worktree yourself, one after another, each with its own port, before you spawn anyone.
3. **Spawn one owner per ticket**: an agent with the job **own** and the ticket's playbook. It keeps `handoff.md` current, so a fresh one can take over. If a spawn is refused because too many are running, wait for one to finish.
4. **Prove each one.** When an owner reports `code-ready <sha>`, check that `git rev-parse dune/<run>` prints that SHA and run [verify](../../verify/SKILL.md) on it. Send what it finds back to the owner as **fix**. New behaviour needs a new verdict. A plain rebase keeps the old one.
5. **Try them together.** Merge the branches in a throwaway worktree and run the tests. Say what conflicts, and the order to merge in.
6. **Ask once** for everything that passed: "open merge requests for the export, search and login fixes?" In punch it mode, don't ask. Then send each owner **ship**.
7. **Babysit them in one loop**, as [babysit](babysit.md) says, when the user wants that or said punch it. A failure or a comment goes to that run's owner.
8. **Keep them moving.** Judge an owner by its commits and its `handoff.md`, not by what it says. Replace one that errored or went quiet for much longer than the others. A steer from the user goes to the run's owner.
9. **Stop at once when the user says stop.** Every owner leaves its work committed and its `handoff.md` current.

**Work the queue.** The repository's own agent instructions name the label and who may add it. If they don't, ask for both. Take only open tickets where one of those people added that label: check the ticket's history. Say which you skipped.

**Reply:** one line per run with what it's for, where it stands and its merge request. Then the order to merge them in, and the asks waiting on the user, all together.
