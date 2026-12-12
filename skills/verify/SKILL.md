---
name: verify
description: "Prove one commit someone else wrote, with checking sized to the change: the lead's own gates for a small change, one verifier for a standard one, a verifier and a bounty hunt for a risky one, and a swarm only when asked. Use for /dune:verify, \"verify this\", \"full check\", or the verify step of a dune run."
---

# Dune verify

A verdict says one commit does what its ticket claims, from someone who didn't write it. It covers that commit only, so it names it: `PASS <sha>` or `CHANGES <sha>`. New code needs a new verdict; a plain rebase keeps it (`git range-diff` shows no change).

## Size it

Pick the smallest row that fits, and say which in one line. The run's size and the writer's **Risky?** line decide it. When unsure, go one row up, never down.

| The change | Who checks | Helpers |
|---|---|---|
| Small: wording, a config value, a few lines nobody can see or call | You run the gates yourself (**Read and check** in the run). No verdict needed | 0 |
| Standard: anything a user can see or call | One verifier: the **proof** lane | 1 |
| Risky: dependencies, migrations, auth, new endpoints, outgoing writes, UI | One verifier on **proof**, plus a [bounty](../bounty/SKILL.md) hunt on the diff | 2 |
| Swarm: the user says "full check", or a verifier found a problem it couldn't pin down | More lanes on the same commit, up to the cap | up to the cap |

The cap is 2 verifiers on one commit, unless the user or the repository's own agent instructions set another. Never spawn more verifiers on one commit than the cap. A fix round on a small fix gets proof alone; a wording-only change gets none.

## Lanes

Each lane is a fresh verifier (`dune:verifier` in Claude Code, `dune-verifier` on Copilot), with the job **verify** and its lane in the brief, the commit SHA, and the ticket's acceptance criteria. Spawn every lane of one verdict in one message, in the background.

- **proof.** Rerun the gates the way CI runs them: lint, typecheck, tests, build. Then drive the real surface the ticket is about, on the run's port: the page in a browser, the request with curl, the command in a shell. Check each acceptance criterion from outside the code. Follow the repository's verification skill (`verify-<app>` under `.github/skills/`, `.claude/skills/` or `.agents/skills/`) and the feature file the ticket touches. When there's none, or a step in it no longer works, say so in the report: the lead runs [verify-setup](../verify-setup/SKILL.md).
- **audit.** Read the whole diff and what it touches, not only the changed lines. Look for tests weakened or special-cased to pass, inputs nobody pictured (empty, huge, duplicated, malformed, concurrent), and behaviour the ticket didn't ask for. Swarm only.
- **hunt.** The bounty skill on the diff: risky changes and swarms.
- A swarm splits the proof lane by surface when there are several (the web page, the API, the CLI), before adding audit.

## Judge

Read every lane's report. Don't trust a lane's summary: a finding counts only with the command that shows it, and you run that command yourself.

- Block only for a problem you can show on this commit: a failing gate, a bug a user would hit, a doc the change made wrong. A problem the base already has doesn't block, unless the change copies it or newly reaches it.
- A lane that didn't record the SHA it checked gets one respawn. A second miss is a gap, and a gap is never a pass.
- Before a PASS, check the SHA is the branch's last commit: `git rev-parse <branch>`. Write the verdict and its SHA in the run's `handoff.md`. Send the findings you could show back to the writer with the job **fix**. Concerns nobody could show go on the merge request for a person's eye.

## Report

The row you picked and why, each lane's verdict in one line, the findings you could show with their commands, the gaps, and the verdict with its SHA.
