---
name: verify-tasks
description: "Start, check and drive the Tasks app (web UI on a port, JSON API, and the tasks CLI) the way a user does, and capture proof. Read before proving any change to Tasks, or when asked how to test it."
---

# Verify Tasks

An example of what `/dune:verify-setup` writes, saved as `SKILL.md`. Only `scripts/doctor.sh` is included here; a real guide ships every script it names. Tasks is a to-do app: a web page, a JSON API and a `tasks` CLI. Every value is this example's own.

## Launch

1. `npm ci` once per checkout.
2. `scripts/start.sh <port>`: sets `TASKS_DATA_DIR=/tmp/tasks-verify-<port>`, migrates, seeds `Buy milk` (open) and `File taxes` (done), starts the server in the background, writes its process id to `/tmp/tasks-verify-<port>/pid`.
3. Ready when `curl -fsS http://127.0.0.1:<port>/health` prints `{"ok":true,"seeded":true}`. A bare `{"ok":true}` means seeding isn't finished: wait.

## Doctor

`scripts/doctor.sh <port>`: read-only. Passes when health says seeded, `/version` prints `git rev-parse --short HEAD`, and the pid file's process owns the port.

## Drive

- Web: Playwright against `http://127.0.0.1:<port>`, by role and name (`getByRole('button', { name: 'Add task' })`).
- API: `curl -fsS -H 'content-type: application/json'`.
- CLI: `TASKS_URL=http://127.0.0.1:<port> npx tasks <command> --json`.

## Proof

Under `/tmp/dune-proof/<run>/`: web gets a screenshot and accessibility snapshot after each action that matters; API and CLI get the command, output and exit code. After any data change, read it back through a second surface.

## Cleanup

`scripts/stop.sh <port>`: stops the pid file's process, never by name, and deletes `/tmp/tasks-verify-<port>/`. Proof stays.

## Features

- [Add a task](features/add-task.md): web form, API and CLI.
