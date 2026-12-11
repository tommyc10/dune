---
name: verify-tasks
description: "Start, check and drive the Tasks app (web UI on a port, JSON API, and the tasks CLI) the way a user does, and capture proof. Read before proving any change to Tasks, or when asked how to test it."
---

# Verify Tasks

An example of what `/dune:verify-setup` writes, saved as `SKILL.md` in the repository. Only `scripts/doctor.sh` is included here; a real guide ships every script it names. Tasks is a small to-do app: a web page, a JSON API behind it, and a `tasks` CLI. Every value below is this example's own; a real guide uses the repository's.

## Launch

1. `npm ci` once per checkout.
2. `scripts/start.sh <port>`: sets `TASKS_DATA_DIR=/tmp/tasks-verify-<port>`, runs migrations, seeds the tasks `Buy milk` (open) and `File taxes` (done), and starts the server on `<port>` in the background, writing its process id to `/tmp/tasks-verify-<port>/pid`.
3. Ready when `curl -fsS http://127.0.0.1:<port>/health` prints `{"ok":true,"seeded":true}`. A bare `{"ok":true}` means seeding hasn't finished: wait and ask again.

## Doctor

`scripts/doctor.sh <port>`: read-only. Passes only when the health check says seeded, `/version` prints this checkout's `git rev-parse --short HEAD`, and the process id in the pid file owns the port. Run it before the first drive and after anything surprising.

## Drive

- Web: Playwright against `http://127.0.0.1:<port>`. Find things by role and name (`getByRole('button', { name: 'Add task' })`), never by CSS position.
- API: `curl -fsS` with `-H 'content-type: application/json'`.
- CLI: `TASKS_URL=http://127.0.0.1:<port> npx tasks <command> --json`.

## Proof

Under `/tmp/dune-proof/<run id>/`: for the web, a screenshot and an accessibility snapshot after each action that matters; for the API and CLI, the command, its output and its exit code. After any change to data, read it back through a second surface (changed in the web page, read with the API).

## Cleanup

`scripts/stop.sh <port>`: stops the process in the pid file, never by name, and deletes `/tmp/tasks-verify-<port>/`. Proof under `/tmp/dune-proof/` stays.

## Features

- [Add a task](features/add-task.md): from the web form, the API and the CLI.
