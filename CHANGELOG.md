# Changelog

## 0.15.0

Choose the helper's model per role, on Claude Code and Copilot, from one small file.

- **`~/.dune/models.md`.** One line per role: `writers: sonnet`, `reviewers: opus @ high`. Roles are writers (write, own, fix, ship, tickets), reviewers (verify, hunt, attack, judge) and explainers (explain). Claude Code defaults: writers sonnet, reviewers opus, explainers opus; `session` leaves the model to the session. A model you name in chat, or your repository's agent instructions name, still wins.
- **Copilot.** Lines under `## copilot` take any Copilot model id. `dune models --copilot writers=claude-opus-4.6 reviewers=gpt-5.5@high` writes a hidden agent file per line, `~/.copilot/agents/dune-<role>.agent.md`, with the model pinned, and the matching `subagents` entries in `~/.copilot/settings.json`. Only `dune-*` files and entries are touched. A role with no copilot line runs on the session's model.
- **`dune models`** shows both sections and where each value came from; `role=default` removes a line. Doctor shows a models line per host and notes an agent file that is missing or out of date.
- **Skills read it.** The way skill picks the model (Claude Code) or the `dune-<role>` agent (Copilot) per role; interrogate and arena use one writer and one reviewer; how and verify-setup use the explainers. Setup has a step to choose them.
- **`/dune:run` is now `/dune:way`**: the lead skill, folder `skills/way/`. The helper rules are `skills/way/worker.md`. The helper agent is now `dune-agent` (`dune:dune-agent` in Claude Code), like pstack's `poteto-agent`. The skills are trimmed to pstack's authoring bar, with the same rules: the helper rules are 20% shorter and `verify-setup` 27%.

## 0.14.0

Dune has one helper, and the lead picks its model for each job.

- **One helper, `dune:agent`.** The verifier agent is gone. Verify, hunt, attack, judge and explain are jobs in the brief for the same helper, and `skills/run/worker.md` holds its rules.
- **The model is chosen per job, in the run skill.** Writing jobs run on sonnet, checking jobs on opus and never on the model that wrote the commit. A model you name, or your repository's agent instructions name, wins. On Copilot the helper runs on the session's model.
- **Removed:** `dune models`, the presets, `models.json`, the generated agent files and the Copilot model setup. (0.15.0 brings back `dune models` in a simpler form.)
- **Before you update:** delete `~/.dune/models.json`. On Copilot, also delete `~/.copilot/agents/dune-*.agent.md` and dune's entries under `subagents` in `~/.copilot/settings.json`.

## 0.13.1

Found by testing the installed plugin in real chats.

- **Plain words reach dune.** "Fix this bug: …" with no command was fixed directly and left uncommitted on main. The session rule now sends every bug and feature through `/dune:run`. Questions and word-for-word edits still don't go through it.
- **Arena cleans up.** The winner is committed on its own branch, and the drafts stay out of the repository and get removed.

## 0.13.0

The playbook is now the flow, and the run skill holds only what's true in all of them.

- **The run skill is half the size** (20 KB to 10 KB). The ten-step run, the small/standard/several sizes and the checker table are gone.
- **Every playbook is a complete flow.** New: `refactoring`, `forensics`, `visual-parity`, `autonomous-run`, `several-runs`, `open-an-mr`, `babysit` and `clean-up`.
- **Principles.** 24 short ones in `skills/run/principles.md`, with when to use each in the run skill.
- **Design first.** `/dune:architect` sketches two shapes and picks one. New `/dune:arena` builds rival versions, and `/dune:interrogate` has two models try to break one.
- **A helper always writes the code**, and the lead reads the diff and proves it on the real thing. A separate verifier checks each run when several go at once, or when you ask.
- **New skills:** `/dune:figure-it-out`, `/dune:show-me-your-work`, `/dune:unslop` and `/dune:benchmark-checklist`.
- **Merge requests** open ready for review, not as drafts, and use the repository's template when it has one. Watching one afterwards is something you ask for, or part of "punch it".
- **Nothing unasked:** dune offers a verification skill and no longer adds one. `learn` and `sharpen` run when you call them.

Kept from dune: it asks once before anything leaves your machine, and it never merges.

## 0.12.0

A run is now plain git: a branch, a merge request and a short handoff note. The commands that tracked runs are gone.

- **Removed:** `dune start`, `log`, `status`, `clean`, `config`, `where` and `init`. The CLI keeps `doctor`, `models` and `permissions`, and only setup uses it.
- **Branches and worktrees** are made with git. A run is named after its ticket (`dune/123-export-dates`), and several at once get worktrees under `~/.dune/worktrees/<repo>/`.
- **Where a run stands** comes from git and the merge request. `~/.dune/notes/<repo>/<run>/handoff.md` holds the rest, and a new session picks up from it.
- **"Shipped" needs proof.** The lead runs three git checks (committed, pushed, up to date with the base) and quotes what they printed.
- **Small changes are lighter:** branch, fix, prove it, ship. No worktree or notes.
- **Settings** that were in `config.json` (base branch, verifier cap, queue label and who may add it) now go in the repository's own agent instructions.
- **The session hook** names the model for each helper in Claude Code, so a run never calls the CLI.
- **Fixed, by removal:** `dune log` accepted any state, and a PASS on a commit that doesn't exist. `dune start` crashed on malformed ticket comments after switching your branch.

**Before you update:** finish open runs or write down where they are. 0.12 doesn't read the old run folders under `~/.dune/repos/` or a repository's `.dune/`. Copy any settings you need, then delete them. Run `/dune:setup` again for the new permissions.

## 0.11.0

Skills that help agents prove work and help people understand code.

- **`/dune:verify-setup`.** Writes the repository's verification skill, a project skill committed in the repo (`.github/skills/verify-<app>/` or `.claude/skills/…`) that any Copilot or Claude chat finds: launch, doctor, drive, proof and cleanup, executable helper scripts, and a feature map. It proves the skill by following it once and lists steps a stand-in environment did for it. Refresh mode reads each feature's source, looks for new features in recent commits, and drives every feature live. Comes with a worked example. `/dune:setup` offers it, `dune doctor` says when a repository has none, and `dune where` prints it.
- Drafted tickets without a tracker now go to the dune folder's `tickets/`, which an in-repo `.dune/` keeps out of git.
- **`/dune:how`** and **`/dune:why`.** How a part of the code works, from the code; why it's that way, from commits, merge requests and tickets.
- **`/dune:teach`.** Explains code or a change in plain words at your pace, using how and why.
- **`/dune:bro`.** Says the last reply again, simply.
- The verifier takes a new **explain** job, used by how and by verify-setup's refresh.

## 0.10.0

The run has a new shape: the lead designs and judges, one briefed helper writes, and checking is sized to the change.

- **One helper, briefed per job.** `agent` (write, own, fix, ship, tickets) and `verifier` (verify, hunt; no edit tools, another model) replace `build`, `check` and `threepio`. Both read `skills/run/worker.md`. Run `dune models` again after updating: it moves your 0.9 model choices over and removes the old Copilot agent files.
- **Design skill.** `/dune:architect` names the data shape, the owning module and the steps before anyone writes.
- **`/dune:verify`.** Proves one commit, sized to the change: the lead's own gates, one verifier, a verifier plus a bounty hunt for risky changes, or a swarm when asked. `verify.max_lanes` in `config.json` caps the verifiers on one commit (default 2).
- **`/dune:bounty`.** Hunts for bugs nobody has reported and keeps only the ones a command proves, re-proven by someone who didn't find them.
- **`/dune:tickets`.** Threepio's ticket drafting, as a skill any helper or the lead can follow.
- **Playbooks.** New `feature`; `spike` is now `investigation` and `poc` is now `prototype`.
- **Fixed:** runs started at the same time got the same number and port.
- **Fixed:** two different tickets with the same title were merged into one run.
- **Fixed:** on Copilot, the checking helper could edit files. The verifier's agent file now lists only read, search, execute and todo tools.
