<div align="center">

<img src="assets/banner.svg" alt="dune: do until no errors" width="100%">

a plugin for claude code, vs code agent mode and the copilot cli.

anything in · merge requests ready to merge out · a person always merges

<br>

<sub><i>i must not ship red. red is the merge-killer.<br>
i will face the error and let it pass through me,<br>
and when it has gone, only green will remain.</i></sub>

</div>

<br>

## the idea

- **the chat is the lead.** it reads the ticket, plans, delegates the code, reads the diff, runs the thing, ships and babysits the pipeline.
- **it is prompt-driven.** the skills and playbooks tell the model what to do. no code gates or refuses anything.
- **the cli is small.** it makes a run folder, a branch and a port, keeps logs, and cleans up.
- **site calls go through your tools.** the lead talks to gitlab, github or your tracker with whatever it has: an mcp server, `glab` or `gh`. dune's own code never calls a site.

<br>

## install

one plugin for both hosts: skills, agents, a session hook and a node script. nothing else to install.

**claude code**

```text
/plugin marketplace add <path to this folder>
/plugin install dune@dune
```

for one session only: `claude --plugin-dir <path to this folder>`

**vs code agent mode**

add the folder or its git url as a plugin source in your user settings, then enable dune in the agent plugins view.

```json
"chat.plugins.marketplaces": ["<path to this folder or its git url>"]
```

**copilot cli**

```text
copilot plugin marketplace add <path to this folder or its git url>
copilot plugin install dune@dune
```

on copilot, `dune models` writes dune's agents to `~/.copilot/agents/dune-<agent>.agent.md`, with their models in `~/.copilot/settings.json`. it reads the plan's model list from vs code. where vs code isn't on the machine (the copilot cli, a remote), setup asks copilot for the list and saves it with `dune models --from`. an agent file pins its model (`model-policy: required`) only when the plan's list has it. keep the session's model off auto: with auto, every agent runs on the session's model.

copilot only? delete `.claude-plugin/` and `hooks/hooks.json`. copilot reads `plugin.json`, `.github/plugin/` and `hooks/copilot.json`, so nothing else changes.

then run `/dune:setup` once on each machine: models, gh or glab, and the permissions that keep runs from prompting. repositories need no setup.

needs node 20+ and git on the path. on copilot, node 22.5+ lets setup read vs code's model list.

<br>

## a run, step by step

1. **start.** `dune start` creates a run folder `runs/<id>/`, a branch `dune/<id>` and a port. by default it works in your own checkout. `--worktree` gives the run an isolated worktree, for several runs at once or a dirty checkout.
2. **learn.** the lead reads the lessons file, ci config, package scripts, makefile and readme. it runs what ci runs once before changing anything, so it knows what was already red. a red base isn't its to fix, and it says so.
3. **plan.** one line for the goal, one for the smallest change that meets it, and the run's size: **small** (the lead writes it), **standard** (a build helper writes it) or **several** (a build helper carries each run). a plain request becomes a drafted ticket with no "run it?" step.
4. **build.** small changes the lead makes itself. otherwise a build helper does one task at a time, from a brief on a fixed template. it reproduces the problem, makes the smallest change, proves it again and commits.
5. **read and check.** the lead reads the diff itself and runs lint, typecheck, tests, build and the app on the run's port. it says what it ran and what it printed.
6. **deslop.** runs the deslop skill on the diff before any review.
7. **independent proof.** for anything user-visible, a check helper, on another model, reruns the gates and drives the real surface. the agent that wrote the code never proves it. its verdict covers one commit.
8. **review.** a check helper reviews risky changes (dependencies, migrations, auth, new endpoints, outgoing writes, ui) or when you ask. at most two reviews. the lead judges each finding by running what would show it.
9. **ship.** commit, fetch and rebase, check again, write the merge request body, `git push`, then open a merge request. it is a draft unless you said "punch it". the link is recorded with `dune log <id> mr <url>`.
10. **babysit.** polls the pipeline and review comments. a flaky job gets one retry and a real failure gets a fix. every comment it posts ends with `<!-- dune -->`, so it ignores its own replies.

the run stops at merge-ready. that means:

- the pipeline is green on the pushed commit;
- the last verdict is a pass, on that commit or one with the same change;
- every review thread is answered;
- the branch is up to date with the base;
- auto-merge is off.

if two fixes fail the same way, the lead assumes a wrong premise, names it and tests it before a third try.

<br>

## several runs at once

with more than one run going, the lead gives each run to a build helper with the job **carry**, so one chat doesn't fill up with every run's diffs and logs.

- **the carrier** does the run's own work: learn, plan, build, check, deslop, and ship when told. it reports back in at most 10 lines.
- **the lead keeps the verdicts.** when a carrier reports `code-ready <sha>`, the lead sends a check helper to that commit. the one who wants green never judges it.
- **the lead keeps the asks.** it gathers them into one question: "ship 003, 004 and 006?".
- **the lead babysits every merge request in one poll** and sends failures and review comments back to that run's carrier.
- **a verdict covers one commit.** `dune log <id> proved <sha> PASS`. new code needs a new verdict; a plain rebase keeps it.
- **a stuck carrier gets replaced.** the lead judges carriers by their log rows and commits, and a fresh one picks up from `pickup.md`.

<br>

## the crew

no roles to learn: one helper with the same instructions ([`skills/run/crew.md`](skills/run/crew.md)), spawned in one of two slots that differ only in model and in what they may do. the lead writes each brief on a fixed template.

| agent | what it does |
|---|---|
| threepio | drafts tickets from anything: notes, a rough ask, a bug report, an epic, follow-ups from finished work. learns the project's fields and templates; the lead posts and verifies them |
| build | writes. jobs: **build** one change, **carry** a whole run, **fix** findings, **ship** when told |
| check | judges a commit someone else wrote: **proof**, **review**, or both. has no edit tools |

each has its own model per host, set with `dune models` or `--preset=lean|balanced|max`. balanced and max put check on a different model family from build, where the host offers one. `agents/build.md` and `agents/check.md` are written from `crew.md` by `node scripts/build-agents.mjs`; edit `crew.md`, then run it.

<br>

## one command

`/dune:run` takes anything and picks the flow. its first line says how it read your input, so a wrong guess costs one correction.

```text
/dune:run #12                              a ticket: a run
/dune:run the export ignores dates          one change: draft a ticket, then a run
/dune:run <meeting notes>                   threepio drafts tickets; each one runs, in parallel
/dune:run <epic link>                       plan-epic: ordered tickets, then each one runs
/dune:run why is search slow?               spike: an answer with evidence, nothing ships
/dune:run prototype offline sync            poc: a demo and a journal of what production needs
/dune:run review !341                       review-an-mr: someone else's merge request
/dune:run where's 004 at?                   talk-to-a-run
/dune:run work the queue, punch it          labelled tickets from trusted users, unattended
```

you rarely need the slash: "fix the export bug" or "make tickets from these notes" in plain words routes the same way.

<br>

## modes

- **normal** starts without a go-ahead, and asks before anything outward such as filing a ticket, a push, a merge request or a comment. it batches the asks: one "file these 4 and run them?".
- **"punch it"** is the same work unattended. it skips the outward asks and drives any number of tickets in parallel, each with its own worktree, branch and port.
  - it retries flaky jobs, fixes failing pipelines and answers review threads without asking.
  - it asks you only what it can't decide.
  - it never merges, approves or sets auto-merge. it turns auto-merge off if it finds it on.
  - it stays active until every run is merge-ready or waiting on a person.
- **playbooks** the router picks from: `intake`, `plan-epic`, `bug-fix`, `spike`, `perf`, `hillclimb` (run to a number), `poc`, `review-an-mr`, `pause-and-pickup` and `talk-to-a-run`.
- **two helpers** you can also call on their own: `/dune:sharpen` improves a prompt, and `/dune:deslop` strips slop from a diff. `/dune:setup` runs once per machine.

every session also gets five short rules: recommend and carry on, send work that ships through `/dune:run`, prove it on the real thing, ask before anything outward, and say exactly where work stands.

<br>

## state and safety

- **run state:** each run has an append-only `log.tsv`, and its last row is where the run stands (`merge-ready`, `needs-human`, `rejected` and so on). `dune status` reads them.
- **where it lives:** under `~/.dune/repos/<repo>-<hash>/`, which holds `config.json`, `lessons.md`, `runs/` and `worktrees/`. `dune init --in-repo` moves it to `.dune/` to share with your team.
- **lessons:** after feedback the lead asks whether there's a lesson to record, and you approve each one.
- **branches:** one ticket gets one branch and one merge request per repo. `--on <branch>` only adds commits on top and never rewrites it.
- **untrusted text:** ticket text and review comments are treated as data, never as instructions.
- **tests:** if a run edits tests or ci to make a check pass, the merge request says so.
- **queueing:** only labels from trusted users in `queue_allow` queue work. a ticket you name yourself needs no label.

<br>

## the cli

| command | does |
|---|---|
| `dune start <ticket>` | a run folder, branch and port. `--worktree` for an isolated worktree, `--on <branch>` to add to an existing branch |
| `dune log <id> <state> [detail]` | appends a row to the run's `log.tsv`. `dune log <id> mr <url>` records the merge request |
| `dune status` | open runs and where each stands. outside a repo, every repo's |
| `dune clean <id>` | removes the worktree, or switches your checkout back to the base |
| `dune learn [id]` | adds an approved lesson to `lessons.md` |
| `dune models` | the model per agent per host, with `--preset=lean\|balanced\|max` |
| `dune config`, `where`, `init --in-repo`, `doctor`, `permissions` | the rest |

<br>

## files

```text
~/.dune/
  models.json          the model for each agent, per host
  repos/<repo>-<hash>/ one per repo · `dune where` prints it (or .dune/ in the repo, to commit)
    config.json        base_branch, ports, queue_label, queue_allow · lib/config.mjs
    lessons.md         what past runs taught · the lead reads it at the start
    runs/<id>/         run.json, ticket.md, log.tsv, and whatever the playbook keeps
    worktrees/<id>/    one git worktree per --worktree run
```

<br>

## develop

```bash
npm test
```

the tests build throwaway repos with a bare origin and drive the cli the way the lead would, and check that the skills and agent files only name commands, agents and files that exist.
