# Add a task

A user adds a task with a title, sees it at the top of the open list, and finds it again after a reload.

## Sub-features

- `add-web` adds from the form on the home page.
- `add-empty` refuses an empty title with a message.
- `add-api` adds through `POST /api/tasks`.
- `add-cli` adds with `tasks add`.

## How to get to it

- The `New task` box and `Add task` button at the top of the home page.
- Pressing Enter in the `New task` box.
- `POST /api/tasks` with `{"title": "..."}`.
- `tasks add "<title>"` in a terminal.

## Driving it

Preconditions: doctor passes; no task is titled `Water plants`.

- **Add from the web.** Type `Water plants` in the `New task` textbox and choose `Add task`. The first item of the `Open tasks` list reads `Water plants`.
- **Persist.** Reload the page. `Water plants` is still first.
- **Read back.** `curl -fsS http://127.0.0.1:<port>/api/tasks?status=open` lists `Water plants` once.
- **Empty title.** Clear the box and choose `Add task`. An alert reads `Give the task a title`, and the list is unchanged.
- **CLI.** `tasks add "Call mum" --json` exits 0 and prints an object with `"title": "Call mum"`.
- **Proof.** Screenshot and accessibility snapshot of the list showing both tasks, saved under `/tmp/dune-proof/<run id>/add-task/`.

## Gotchas

- Enter in the box submits; Enter anywhere else does nothing.
- The list re-sorts a second after an add. Wait for the item, not a fixed time.
- The CLI prints a table without `--json`; assert on JSON only.
