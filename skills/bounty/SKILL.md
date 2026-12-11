---
name: bounty
description: "Hunt for bugs nobody has reported, and keep only the ones a command proves. Fixes nothing. Use for /dune:bounty, \"find bugs in X\", \"bug hunt\", before a release, on a risky diff as the verify skill's hunt lane, or on someone else's merge request."
---

# Dune bounty

A bounty pays only for proof. A bug counts when a command fails on the current commit and shows expected against actual. Anything less is a suspicion, and suspicions are reported apart.

`dune` means `node <dune>/bin/dune.mjs`, where `<dune>` is two folders above this skill's folder.

Open a todo list with the four phases before spawning anything.

## 1. Frame

- **Scope:** a path, a feature, a diff (`git diff <base>...<sha>`) or a merge request. Name the commit SHA you hunt on.
- **Budget:** how many hunters (default 2, at most `verify.max_lanes` from `dune config` when the hunt is a verify lane, at most 4 otherwise) and a time limit. Say both in your first line.
- **Slices:** split the scope so hunters don't overlap: by area (one module, endpoint or screen each) or by kind of bug:
  - bad input: empty, huge, duplicated, malformed, unicode, negative, missing fields;
  - error paths: what happens when the network, the disk or a dependency fails;
  - concurrency and order: two at once, retries, a step run twice;
  - auth and permissions: the wrong user, no user, an expired session;
  - data: migrations, defaults, nulls, time zones, rounding.
  Pick the kinds that fit the scope. A diff that adds an endpoint gets input and auth; a migration gets data.

Outside a run, hunt in a worktree so nothing touches the user's checkout: `dune start --worktree - <<'EOF'` with a ticket titled `Bounty: <scope>`.

## 2. Hunt

Spawn one verifier (`dune:verifier` in Claude Code, `dune-verifier` on Copilot) per slice, with the job **hunt**, its slice, the SHA, and the run's port. Spawn them all in one message, in the background. Without a subagent tool, hunt the slices yourself, one after another.

Each hunter, for each bug it claims:

- the command or test that fails on the SHA, and what it printed;
- what should have happened instead, and why (the ticket, the docs, the code's own contract);
- where in the code the cause is, if it found it;
- how bad it is: data loss or security, a user blocked, a user annoyed, cosmetic.

A hunter reports how much of its slice it covered: "checked 4 of 6 endpoints". It edits no code.

## 3. Re-prove

Hunters want to find bugs, so they don't judge their own. For each claimed bug, run its repro yourself, or give a batch to one fresh verifier that didn't hunt. It counts only if it fails the way the hunter said. Merge duplicates: two repros with one cause are one bug. A repro that passes, or fails for another reason, becomes a suspicion.

## 4. Report

1. A table of proven bugs, worst first: what breaks, where, how bad, and the repro command.
2. Suspicions, one line each, and why they didn't count.
3. Coverage: each slice, and how much of it was hunted. A slice nobody finished is a gap, never "no bugs".

Then hand off. As a verify lane, the lead sends the proven bugs to the writer with the job **fix**. On its own, offer to turn them into tickets through [intake](../run/playbooks/intake.md), each of which then runs through [bug-fix](../run/playbooks/bug-fix.md). Filing tickets is outward: ask first unless the user said punch it.
