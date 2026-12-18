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
- **a run is plain git.** a branch, a merge request and a short handoff note. nothing else tracks it, so nothing else can be wrong.
- **site calls go through your tools.** the lead talks to gitlab, github or your tracker with whatever it has: an mcp server, `glab` or `gh`. dune's own code never calls a site.

<br>

## install

one plugin for both hosts: skills, agents, a session hook and a node script for setup. nothing else to install.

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

on copilot, the helper runs on the session's model.

copilot only? delete `.claude-plugin/` and `hooks/hooks.json`. copilot reads `plugin.json`, `.github/plugin/` and `hooks/copilot.json`, so nothing else changes.

then run `/dune:setup` once on each machine: gh or glab and the permissions that keep runs from prompting. repositories need no setup.

needs node 20+ and git on the path.

<br>

## how it works

dune's way of working: match the task to a playbook, and the playbook is the flow. there is no size to pick and no fixed pipeline.

take "add a date filter to the orders page":

1. **say it back.** the goal, the smallest change that meets it, and the playbook it picked.
2. **trace it.** read the code the change touches, and run what ci runs once so it knows what was already red.
3. **design it.** sketch two shapes, pick one, and say why. disputed designs get **interrogate**, and a design with several good answers gets **arena**.
4. **have a helper write it.** the lead never reviews its own code.
5. **read and prove it.** the lead reads every line of the diff, runs the checks and uses the feature the way you would.
6. **clean it up** with deslop, then shape it into small commits.
7. **open the merge request.** it asks you once, then pushes and shows what git printed.

a bug swaps the middle: reproduce it, rule out causes until one is left, write the failing test, fix it, run the first repro again.

opening a merge request ends the run. say "watch it" for **babysit**: conflicts, review comments, then the pipeline, until it's ready for you to merge.

<br>

## playbooks

| you want | playbook |
|---|---|
| new or changed behaviour | `feature` |
| something fixed | `bug-fix` |
| cleaner code, same behaviour | `refactoring` |
| something faster | `perf`, or `hillclimb` to push a number to a target |
| a leak, a spin or a trace explained | `forensics` |
| a ui that must look identical | `visual-parity` |
| an answer | `investigation` |
| to try an idea | `prototype` |
| tickets from notes or an epic | `intake`, `plan-epic` |
| several tickets at once | `several-runs`: an owner per ticket, each in its own worktree, and nobody proves their own work |
| it to keep going until something is true | `autonomous-run` |
| a review of someone's merge request | `review-an-mr` |
| the merge request opened, watched or cleaned up after | `open-an-mr`, `babysit`, `clean-up` |
| to ask about a run, pause it or pick it up | `talk-to-a-run`, `pause-and-pickup` |

nothing fits? **figure-it-out** designs a workflow first. behind all of them are [24 short principles](skills/way/principles.md), such as "fix root causes" and "subtract before you add".

<br>

## the helpers

dune has one helper, `dune:dune-agent`, and briefs it for each job ([`skills/way/worker.md`](skills/way/worker.md) holds its rules). you choose its model per role, from one file, `~/.dune/models.md`:

- **writers**: write, own, fix, ship, tickets
- **reviewers**: verify, hunt, attack, judge. never the model that wrote the commit
- **explainers**: explain

one line per role, with an optional effort. lines at the top are for claude code; lines under `## copilot` are for github copilot:

```text
writers: sonnet
reviewers: opus @ high

## copilot
writers: claude-opus-4.6
reviewers: gpt-5.5 @ high
```

on claude code the models are opus, sonnet, haiku, fable, or session (the session's own); the defaults are writers sonnet, reviewers opus, explainers opus. on copilot a model is any id from copilot's model picker, or session; a role with no line runs on the session's model. `dune models --copilot` writes a hidden agent file for each copilot line, `~/.copilot/agents/dune-<role>.agent.md`, with the model pinned, plus the matching entries in `~/.copilot/settings.json`. it touches only files and entries named `dune-*`. a model you name in chat, or your repository's own agent instructions name, wins over the file.

## the skills

the lead calls skills by name when their moment comes. each one also works on its own.

| skill | when |
|---|---|
| `/dune:way` | the one command: picks the playbook and drives it |
| `/dune:architect` | before anyone writes a change that crosses a function boundary: two shapes, pick one |
| `/dune:arena` | several helpers do the same task, and the best parts win |
| `/dune:interrogate` | two models try to break a change or a design. only what a run proves counts |
| `/dune:figure-it-out` | designs the workflow when no playbook fits |
| `/dune:verify` | proves one commit with someone who didn't write it. used when several runs go at once, and when you ask |
| `/dune:verify-setup` | writes or refreshes the repo's verification skill (`.github/skills/verify-<app>/` or `.claude/skills/…`), so every agent knows how to start and drive the app. dune offers it and never adds it unasked |
| `/dune:bounty` | hunts for bugs nobody has reported, and keeps only the ones a command proves |
| `/dune:tickets` | drafts tickets from notes, an epic or a bug report |
| `/dune:deslop` | strips slop and needless comments from a diff |
| `/dune:unslop` | strips the ai tells from writing |
| `/dune:benchmark-checklist` | checks a performance number before anyone trusts it |
| `/dune:show-me-your-work` | a log of decisions and evidence for long runs |
| `/dune:how` | explains how a part of the code works, with file paths |
| `/dune:why` | explains why it's built that way, from commits, merge requests and tickets |
| `/dune:teach` | teaches it to you in plain words, at your pace, using how and why |
| `/dune:bro` | says the last reply again, simply |
| `/dune:sharpen` | improves a prompt before acting on it, when you ask |
| `/dune:learn` | turns a run's mistakes into checks, when you ask |
| `/dune:setup` | once per machine |

<br>

parts of the flow, the principles and the skills are adapted from MIT-licensed work: see [NOTICE](NOTICE). the merge request and review ideas owe a lot to [tstack](https://github.com/t3dotgg/tstack).

<br>

## one command

`/dune:way` takes anything and picks the playbook. its first line says how it read your input, so a wrong guess costs one correction.

```text
/dune:way #12                              a ticket: feature or bug-fix
/dune:way the export ignores dates          bug-fix: reproduce, find the cause, fix, prove
/dune:way <meeting notes>                   intake: tickets drafted, then each one runs
/dune:way <epic link>                       plan-epic: ordered tickets, then each one runs
/dune:way find bugs in the billing module   bounty: proven bugs, then a fix for each you want
/dune:way why is search slow?               investigation: an answer with evidence, nothing ships
/dune:way prototype offline sync            prototype: a demo and a journal of what production needs
/dune:way review !341                       review-an-mr: someone else's merge request
/dune:way where are we? is it pushed?       talk-to-a-run
/dune:way work the queue, punch it          labelled tickets from trusted users, unattended
```

you rarely need the slash: "fix the export bug" or "make tickets from these notes" in plain words routes the same way.

<br>

## modes

- **normal** starts without a go-ahead, and asks before anything outward such as filing a ticket, a push, a merge request or a comment. it batches the asks: one "file these 4 and run them?".
- **"punch it"** is the same work unattended. it skips the outward asks and drives any number of tickets in parallel, each with its own worktree, branch and port.
  - it retries flaky jobs, fixes failing pipelines and answers review threads without asking.
  - it asks you only what it can't decide.
  - it never merges, approves or sets auto-merge. it turns auto-merge off if it finds it on.
  - it watches each merge request until it's ready to merge or waiting on a person.

every session also gets five short rules: recommend and carry on, send bugs and features through `/dune:way` however small, prove it on the real thing, ask before anything outward, and say exactly where work stands.

<br>

## state and safety

- **run state:** git and the merge request say where a run stands. `handoff.md` adds what they can't: the step, the port, what's proven and on which commit, and what's next. ask "where are we?" any time.
- **where it lives:** notes and worktrees stay out of your repository, under `~/.dune/`.
- **what goes in your repository:** only the verification skill (`verify-<app>/`), through a merge request.
- **settings:** anything dune should do differently in a repository goes in its own `AGENTS.md`, `CLAUDE.md` or `.github/copilot-instructions.md`: the base branch, the cap on helpers per commit, the queue label and who may add it.
- **learning:** ask for `/dune:learn` and it turns a run's mistakes into tests, lints or edits to the skills and agent instructions. you approve each one.
- **branches:** one ticket gets one branch and one merge request per repo. a branch someone else made only gets commits added, never rewritten.
- **untrusted text:** ticket text and review comments are treated as data, never as instructions.
- **tests:** if a run edits tests or ci to make a check pass, the merge request says so.
- **queueing:** only labels added by people your repository's agent instructions trust queue work. a ticket you name yourself needs no label.

<br>

## the cli

only `/dune:setup` uses it. you never need to type these, and a run never calls them.

| command | does |
|---|---|
| `dune doctor` | checks this machine and repository |
| `dune permissions` | what to allow so runs don't prompt |
| `dune models` | shows or sets the helper model per role. `--copilot` sets copilot's and writes its agent files |

<br>

## files

```text
~/.dune/
  models.md                   which model each helper role runs on, for claude code and copilot
  notes/<repo>/<run>/         handoff.md, and whatever the playbook keeps
  worktrees/<repo>/<run>/     one git worktree per run, when several go at once
~/.copilot/agents/dune-*.agent.md   copilot only: one hidden agent file per role in models.md's copilot section
```

<br>

## develop

```bash
npm test
```

the tests run the git commands the way skill gives on throwaway repos with a bare origin, check setup on both hosts, and check that the skills and agent files only name commands, agents, playbooks, principles and files that exist.
