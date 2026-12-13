# Open a merge request

The end of every playbook that changes code.

1. Run [deslop](../../deslop/SKILL.md) over the diff. Rerun the checks if it changed anything.
2. Shape the branch into small commits that make sense in order. Leave unrelated work out.
3. `git fetch origin` and rebase onto `origin/<base>`. Never rewrite a branch someone else made: merge the base in instead. Run the checks again on the result.
4. Write the title as `type(scope): subject`, unless the repository does it another way. Fill in the repository's own merge request template when there is one. Otherwise write a one-minute briefing of 40 lines at most, with these headings, leaving out empty ones: **Why**, **What changed**, **Scope**, **Tradeoffs**, **Blast radius**, **Verification**. Say so if a test, test config or CI file changed to make a check pass. Link long evidence instead of pasting it.
5. Ask once, unless the user said punch it: show the title, what it does and how you proved it.
6. `git push -u origin <branch>`. After a rebase of your own `dune/<run>` branch, add `--force-with-lease`.
7. Open it ready for review, with an MCP server, `glab` or `gh`. Make it a draft when the user asks for one. Leave auto-merge off.
8. Prove it's out. Run these and quote what they print:

   ```bash
   git fetch origin
   git status --short                           # nothing: everything is committed
   git rev-parse HEAD origin/<branch>           # the same SHA twice: it's pushed
   git log --oneline HEAD..origin/<base>        # nothing: it's up to date with the base
   ```

   Anything else means it isn't out yet. Say exactly what's missing.

Opening a merge request doesn't start a [babysit](babysit.md). Offer it. Punch it mode includes it.
