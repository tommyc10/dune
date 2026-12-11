---
name: verify-setup
description: "Write, or bring up to date, this repository's verification skill: how an agent starts the app, checks it's ready, drives each feature the way a user does, captures proof and cleans up. It's saved in the repository as a project skill, so every agent finds it, in or out of a dune run. Use for /dune:verify-setup, \"set up verification\", \"how should agents test this app\", from /dune:setup, or when a dune run had to work out how to drive the app."
---

# Dune verify-setup

A verifier that has to work out how to start and drive the app on every run is slow, and it proves the wrong thing when it guesses. This skill writes that knowledge down once, as a **verification skill** saved in the repository, and keeps it honest. Dune's verifiers read it before driving anything, and because it's a normal project skill, so does any Copilot or Claude chat in the repository.

`dune` means `node <dune>/bin/dune.mjs`, where `<dune>` is two folders above this skill's folder. `dune where` prints the verification skill's path once one exists.

## Where it goes

`<skills>/verify-<app>/`, where `<app>` is the app's short name and `<skills>` is the repository's project skill folder:

- the one the repository already uses, if it has `.github/skills/`, `.claude/skills/` or `.agents/skills/`;
- otherwise `.github/skills/` on Copilot and `.claude/skills/` in Claude Code. The Copilot CLI reads all three; VS Code's Copilot reads `.github/skills/`.

```text
<skills>/verify-<app>/
  SKILL.md             launch, doctor, drive, proof, cleanup, and the feature index
  features/<name>.md   one per user-facing feature
  scripts/             the helpers it names, executable
```

It's part of the repository and gets committed, like tests. Adding or changing it goes through a merge request like any other change: ask first, unless the user said punch it. [example/](example/SKILL.example.md) is a complete small one: copy its shape, not its values.

Say in your first line which mode you're in: **create** when there's no verification skill, **refresh** when there is. You write it for the next agent, not for a person: it is read cold, in the middle of a task, by an agent that has never seen the app.

## Create

### 1. Read the repository, not the user

Answer these from the code. Ask the user only what you can't observe, such as a test account, and never write a secret into the skill: name the environment variable that holds it.

- **Surface:** what does a user actually touch? A web app, an API, a CLI, a library, a worker that reads a queue? Pick the main one and note the others.
- **Run:** how does it start locally? Prefer the repository's own command (package scripts, Makefile, README, docker compose). Note ports, environment variables, seed data and login.
- **Drive:** how can an agent use it? The repository's own end-to-end tests and scripts first. Then a generic way: a browser through Playwright for a web app, `curl` for an API, a shell for a CLI, a short script for a library.
- **Proof:** what evidence can be captured? Screenshots, accessibility snapshots, response bodies, command output and exit codes, rows in a database, files written, logs.
- **Isolation:** can two copies run side by side (ports, data folders)? Dune gives each run its own port. If the app can't take one, say so in the skill: refusing to drive a shared instance beats corrupting someone's data.

If the base doesn't build or start as it is, fix that first or report exactly what's broken. A skill written against a broken base teaches the wrong steps. When something irrelevant blocks startup (a sample config, an empty static folder), the skill may create it, marked as verification scaffolding, and remove it at cleanup.

### 2. Write `SKILL.md`

Frontmatter first, or no host will load it: `name: verify-<app>` and a `description` that names the app, its surfaces, and when to read it. Then these sections, each from what step 1 found, with no placeholders left:

- **Launch:** the exact command that starts the app for verification from an empty data folder, with migrations and seed data, on a given port. How to tell it's ready: a log line or a health URL. Ready means usable, not just that a process answers: a database can pass its health check while its seed scripts still run. For a short-lived CLI, launch means build or install once, then a fresh shell per drive.
- **Doctor:** one read-only check that answers "is this instance worth driving?": the process is up, it's this checkout's build, the port is ours, login works.
- **Drive:** the general way to use the app, with real selectors, routes and commands from this repository, not examples. Prefer stable handles (roles and names, test ids, route paths, command names) over positions on screen.
- **Proof:** what to capture and where it goes, under `/tmp/dune-proof/<run id>/`. Use the real user path, not a test-only endpoint or an internal setter. Capture the action and the state it leads to, not just the final screen. Check side effects (rows, files, messages sent) as well as what's visible. Mocks only where production already isolates the outside system. A "dry run" or test mode gets checked for what it really skips, by watching files, the network and git, not trusted by its name.
- **Cleanup:** how to stop what the verifier started. Stop what you started, by the process id you recorded, never by process name. Proof survives cleanup.
- **Features:** one line per feature file, linked.

### 3. Ship the helpers it names

Anything fiddly gets a script in `scripts/`: start, doctor, stop, log in, reset the data. Each one is executable, takes its inputs as arguments (the port first), says what went wrong when it fails, and is shown in `SKILL.md` with exactly how to call it. A helper the reader has to reverse-engineer is not a helper. Name a script only once it exists.

### 4. Seed the feature map

One file in `features/` per user-facing feature: start with the 3 to 5 that matter most, found from routes, commands, menus or the docs. Each file has a title, one paragraph saying what the feature does for a user, then four sections in this order:

1. **Sub-features:** a short id and one line for each behaviour.
2. **How to get to it:** every way a user reaches it.
3. **Driving it:** the preconditions, then each user action paired with the exact command and what you should see.
4. **Gotchas:** traps that waste a run or make it prove the wrong thing.

A journey that needs data the seed doesn't have reports a failure and notes why under Gotchas. Never weaken a journey to make it pass. The map is the record of what verification covers: a proof that drives one convenient way in is incomplete when the map lists others.

### 5. Prove it before handing it over

Follow it end to end once: launch, doctor, drive one feature, capture proof, clean up. Then check the proof is still where the skill says. Fix whatever failed, and run cleanup after every failed try too, so nothing is left running on a port. A skill that was never run is a draft, not a deliverable.

If you proved it somewhere that stands in for the real target (a local stack instead of the shared test environment, a container instead of a fresh machine), list in the skill every step the stand-in did for you that the real target won't. Those steps stay unproven until a run on the real target covers them.

## Refresh

The app changes, and the skill drifts with it. Run this when a verifier hit a step that no longer works, after a big change, or when the user asks. Edit only the verification skill's own folder, never the app's code.

1. **Index.** Every feature file is listed in `SKILL.md`, and every listed file exists. Fix missing, extra, duplicate and dead entries.
2. **Read the source, per feature.** Spawn one verifier (`dune:verifier` in Claude Code, `dune-verifier` on Copilot) per feature file, with the job **explain**: how the feature works in the code now, where the file is wrong (with file paths), and one recipe to check it live. Spawn them in one message, in the background. They never drive the app and never edit. Without a subagent tool, read them yourself, one after another.
3. **Look for new features.** Read the commits since the skill last changed (`git log <skill's last commit>..HEAD`) for user-facing surfaces the map doesn't have: a new route, command, screen or endpoint. Name a source file before you call one missing.
4. **Drive every feature live, yourself.** Follow the skill's own launch: one instance driven feature by feature for a server or a UI, a fresh shell per drive for a CLI. Hold three rules the whole time, whatever fails:
   - **Health first.** Run doctor before the first drive, and again after any failed or surprising drive. When doctor can't see the problem (a stuck screen on a healthy process), reset to a known state or relaunch rather than hope.
   - **Proof survives.** Proof captured so far is still where the skill says after every cleanup. Check it; don't assume it.
   - **Nothing left behind.** What a drive started stops when the drive ends, failed or not.
   A feature you can't reach counts as unreachable only with the exact thing missing (a login, a licence, an outside service) and what you tried. If the map doesn't mention that need, the map is wrong.
5. **Sort what you found.** A wrong or missing description is drift: fix the file. A working feature the skill can't drive is a gap: fix the skill or its scripts, then drive it again before you call it fixed. A feature that's broken is a bug in the app: report it to the user, and keep it out of the skill.
6. **Ship or stop.** Report one of: **clean** (every feature covered, nothing to change), **changed** (the fixes, as one merge request), or **blocked** (what stopped you, exactly).

## Report

The mode, the skill's path, the features covered, the one feature driven end to end and the proof it left, any stand-in steps still unproven, and anything the user must supply, such as a test account.
