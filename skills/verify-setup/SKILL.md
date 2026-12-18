---
name: verify-setup
description: "Write, or bring up to date, this repository's verification skill: how an agent starts the app, checks it's ready, drives each feature the way a user does, captures proof and cleans up. It's saved in the repository as a project skill, so every agent finds it, in or out of a dune run. Use for /dune:verify-setup, \"set up verification\", \"how should agents test this app\", or when the user accepts the offer from /dune:setup or a dune run."
---

# Dune verify-setup

Write down once how to start and drive the app, as a **verification skill** in the repository. Dune's helpers read it before driving anything, and so does any Copilot or Claude chat there. The next agent reads it cold, mid-task, having never seen the app. Say your mode in your first line: **create** when there's no verification skill, **refresh** when there is.

## Where it goes

`<skills>/verify-<app>/`, where `<skills>` is the folder the repository already uses (`.github/skills/`, `.claude/skills/` or `.agents/skills/`), else `.github/skills/` on Copilot and `.claude/skills/` in Claude Code.

```text
<skills>/verify-<app>/
  SKILL.md             launch, doctor, drive, proof, cleanup, feature index
  features/<name>.md   one per user-facing feature
  scripts/             the helpers it names, executable
```

It's committed like tests, through a merge request: ask first, unless the user said punch it. [example/](example/SKILL.example.md) is a complete small one: copy its shape, not its values.

## Create

### 1. Read the repository, not the user

Answer from the code. Ask only what you can't observe, such as a test account. Never write a secret into the skill: name the environment variable.

- **Surface:** what a user touches (web, API, CLI, library, worker). Pick the main one, note the rest.
- **Run:** the repository's own start command (scripts, Makefile, README, compose), ports, environment, seed data, login.
- **Drive:** its own end-to-end tests and scripts first, then Playwright for web, `curl` for an API, a shell for a CLI, a short script for a library.
- **Proof:** screenshots, accessibility snapshots, response bodies, output and exit codes, rows, files, logs.
- **Isolation:** can two copies run side by side? Dune gives each run its own port. If the app can't take one, say so: refusing to drive a shared instance beats corrupting someone's data.

If the base doesn't build or start, fix that first or report exactly what's broken. Something irrelevant blocking startup (a sample config, an empty static folder) may be created, marked as verification scaffolding, and removed at cleanup.

### 2. Write `SKILL.md`

Frontmatter `name: verify-<app>` and a `description` naming the app, its surfaces and when to read it. Then these sections, from step 1, no placeholders:

- **Launch:** the exact command, from an empty data folder with migrations and seed, on a given port. How to tell it's ready: a log line or health URL. Ready means usable, not just answering (a database can pass its health check while seed scripts still run). A short-lived CLI: build or install once, fresh shell per drive.
- **Doctor:** one read-only check that this instance is worth driving: process up, this checkout's build, our port, login works.
- **Drive:** the real selectors, routes and commands, preferring stable handles (roles and names, test ids, routes, command names) over positions.
- **Proof:** what to capture, under `/tmp/dune-proof/<run>/`. Use the real user path, never a test-only endpoint. Capture the action and the state it leads to, and side effects (rows, files, messages). Mock only what production already isolates. Check what a "dry run" mode really skips by watching files, network and git.
- **Cleanup:** stop what you started by the process id you recorded, never by name. Proof survives.
- **Features:** one linked line per feature file.

### 3. Ship the helpers it names

Anything fiddly (start, doctor, stop, log in, reset) gets an executable script in `scripts/` that takes the port first, says what went wrong, and is shown in `SKILL.md` with how to call it. Name a script only once it exists.

### 4. Seed the feature map

One file per user-facing feature, starting with the 3 to 5 that matter most (from routes, commands, menus, docs). Each has a title, one paragraph on what it does for a user, then in order:

1. **Sub-features:** a short id and one line each.
2. **How to get to it:** every way a user reaches it.
3. **Driving it:** preconditions, then each action paired with the exact command and what you should see.
4. **Gotchas:** traps that waste a run or prove the wrong thing.

A journey needing data the seed lacks reports a failure and notes why in Gotchas. Never weaken a journey to pass. The map is the record of what verification covers: a proof that drives one convenient way in is incomplete when the map lists others.

### 5. Prove it

Follow it end to end once: launch, doctor, drive one feature, capture proof, clean up, and check the proof is where the skill says. Fix what failed and run cleanup after every failed try. A skill never run is a draft. If you proved it on a stand-in (local stack for the shared test environment, container for a fresh machine), list every step the stand-in did that the real target won't: those stay unproven.

## Refresh

Run when a helper hit a step that no longer works, after a big change, or when asked. Edit only the verification skill's folder, never the app.

1. **Index.** Every feature file is listed, every listed file exists. Fix missing, extra, duplicate and dead entries.
2. **Read the source, per feature.** One `dune:dune-agent` per feature file as an explainer (the explainers line in `~/.dune/models.md`), job **explain**: how it works in the code now, where the file is wrong (with paths), and one recipe to check it live. One message, in the background; they never drive or edit. Without a subagent tool, read them yourself.
3. **New features.** Read `git log <skill's last commit>..HEAD` for new routes, commands, screens or endpoints the map lacks. Name a source file before you call one missing.
4. **Drive every feature live, yourself,** by the skill's own launch. Throughout:
   - **Health first.** Doctor before the first drive and after any failed or surprising one. If doctor can't see the problem, reset or relaunch.
   - **Proof survives.** Check it's where the skill says after every cleanup.
   - **Nothing left behind.** What a drive started stops when it ends, failed or not.

   A feature is unreachable only with the exact thing missing (login, licence, outside service) and what you tried. If the map doesn't mention that need, the map is wrong.
5. **Sort.** Wrong or missing description: drift, fix the file. Working feature the skill can't drive: a gap, fix the skill or scripts and drive again. Broken feature: an app bug, report it and keep it out of the skill.
6. **Report one:** **clean**, **changed** (the fixes, one merge request) or **blocked** (exactly what stopped you).

## Report

The mode, the skill's path, features covered, the feature driven end to end and its proof, stand-in steps still unproven, and anything the user must supply.
