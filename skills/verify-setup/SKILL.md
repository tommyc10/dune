---
name: verify-setup
description: "Write, or bring up to date, this repository's verification guide: how an agent starts the app, checks it's ready, drives each feature the way a user does, captures proof and cleans up. Every dune verifier reads it. Use for /dune:verify-setup, \"set up verification\", \"how should agents test this app\", from /dune:setup, or when a dune run had to work out how to drive the app."
---

# Dune verify-setup

A verifier that has to work out how to start and drive the app on every run is slow, and it proves the wrong thing when it guesses. This skill writes that knowledge down once, as the repository's **verification guide**, and keeps it honest. Every verifier reads it before driving anything.

`dune` means `node <dune>/bin/dune.mjs`, where `<dune>` is two folders above this skill's folder. The guide lives in the repository's dune folder: `dune where` prints it as `verify`. It is `.dune/verify/` when the team shares the dune folder (`dune init --in-repo`), so it's committed with the code; otherwise it's yours alone under `~/.dune/`.

```text
verify/
  README.md            launch, doctor, drive, proof, cleanup, and the feature index
  features/<name>.md   one per user-facing feature
```

Say in your first line which mode you're in: **create** when there's no guide, **refresh** when there is. You write the guide for the next agent, not for a person: it is read cold, in the middle of a task, by an agent that has never seen the app.

## Create

### 1. Read the repository, not the user

Answer these from the code. Ask the user only what you can't observe, such as a test account's password, and never write a secret into the guide: name the environment variable that holds it.

- **Surface:** what does a user actually touch? A web app, an API, a CLI, a library, a worker that reads a queue? Pick the main one and note the others.
- **Run:** how does it start locally? Prefer the repository's own command (package scripts, Makefile, README, docker compose). Note ports, environment variables, seed data and login.
- **Drive:** how can an agent use it? The repository's own end-to-end tests and scripts first. Then a generic way: a browser through Playwright for a web app, `curl` for an API, a shell for a CLI, a short script for a library.
- **Proof:** what evidence can be captured? Screenshots, response bodies, command output and exit codes, rows in a database, files written, logs.
- **Isolation:** can two copies run side by side (ports, data folders)? Dune gives each run its own port. If the app can't take one, say so in the guide.

If the base doesn't build or start as it is, fix that first or report exactly what's broken. A guide written against a broken base teaches the wrong steps.

### 2. Write `verify/README.md`

These sections, each from what step 1 found, with no placeholders left:

- **Launch:** the exact command that starts the app for verification from an empty data folder, with migrations and seed data, on the run's port. How to tell it's ready: a log line or a health URL. Ready means usable, not just that a process answers. For a short-lived CLI, launch means build or install once, then a fresh shell per drive.
- **Doctor:** one read-only check that answers "is this instance worth driving?": the process is up, it's this checkout's build, the port is ours, login works. Run it before the first drive and after anything surprising.
- **Drive:** the general way to use the app, with real selectors, routes and commands from this repository, not examples. Prefer stable handles (labels, test ids, route paths, command names) over positions on screen.
- **Proof:** what to capture for a verdict and where it goes, under `/tmp/dune-proof/<run id>/`. Use the real user path, not a test-only endpoint. Capture the action and the state it leads to, not just the final screen. Check side effects (rows, files, messages) as well as what's visible. A "dry run" mode gets checked for what it really skips.
- **Cleanup:** how to stop what the verifier started. Stop what you started, never by process name. Proof survives cleanup.
- **Features:** one line per feature file, linked.

### 3. Seed the feature map

One file in `features/` per user-facing feature: start with the 3 to 5 that matter most, found from routes, commands, menus or the docs. Each file has a title, one paragraph saying what the feature does for a user, then four sections in this order:

1. **Sub-features:** a short id and one line for each behaviour.
2. **How to get to it:** every way a user reaches it.
3. **Driving it:** the preconditions, then each user action paired with the exact command and what you should see.
4. **Gotchas:** traps that waste a run or make it prove the wrong thing.

A journey that needs data the seed doesn't have reports a failure and notes why under Gotchas. Never weaken a journey to make it pass.

### 4. Prove the guide before handing it over

Follow it end to end once: launch, doctor, drive one feature, capture proof, clean up. Then check the proof still exists after cleanup. Fix whatever failed, and clean up after every failed try too, so nothing is left running on a port. A guide that was never run is a draft, not a guide.

## Refresh

The app changes, and the guide drifts with it. Run this when a verifier hit a step that no longer works, after a big change, or when the user asks.

1. **Index.** Every feature file is listed in the README and every listed file exists.
2. **Read the source, per feature.** Spawn one verifier (`dune:verifier` in Claude Code, `dune-verifier` on Copilot) per feature file, with the job **explain**: how the feature works in the code now, where the guide is wrong, and one recipe to check it live. Spawn them in one message, in the background. Without a subagent tool, read them yourself, one after another.
3. **Drive every feature live**, yourself, one at a time, on one instance: doctor first, and doctor again after any failed drive.
4. **Sort what you found.** A wrong or missing description is drift: fix the guide. A working feature the guide can't drive is a gap: fix the guide. A feature that's broken is a bug in the app: report it to the user, and keep it out of the guide.
5. **Ship or stop.** Edit only the guide, never the app's code. With an in-repo `.dune/`, the change is a merge request like any other: ask first. Report one of: **clean** (nothing to change), **changed** (what you fixed), or **blocked** (what stopped you).

## Report

The mode, the guide's path, the features covered, the one feature driven end to end and the proof it left, and anything the user must supply, such as a test account.
