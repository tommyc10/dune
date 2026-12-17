# Add a task

A user adds a task with a title, sees it at the top of the open list, and finds it after a reload.

## Sub-features

- `add-web` adds from the home page form.
- `add-empty` refuses an empty title with a message.
- `add-api` adds through `POST /api/tasks`.
- `add-cli` adds with `tasks add`.

## How to get to it

- The `New task` box and `Add task` button on the home page (Enter in the box also submits).
- `POST /api/tasks` with `{"title": "..."}`.
- `tasks add "<title>"`.

## Driving it

Preconditions: doctor passes; no task titled `Water plants`.

- **Add from the web.** Type `Water plants` in the `New task` textbox, choose `Add task`. The first item of `Open tasks` reads `Water plants`.
- **Persist.** Reload. It's still first.
- **Read back.** `curl -fsS http://127.0.0.1:<port>/api/tasks?status=open` lists it once.
- **Empty title.** Clear the box, choose `Add task`. An alert reads `Give the task a title`; the list is unchanged.
- **CLI.** `tasks add "Call mum" --json` exits 0 and prints an object with `"title": "Call mum"`.
- **Proof.** Screenshot and accessibility snapshot of the list with both tasks, under `/tmp/dune-proof/<run id>/add-task/`.

## Gotchas

- Enter only submits inside the box.
- The list re-sorts a second after an add: wait for the item, not a fixed time.
- The CLI prints a table without `--json`; assert on JSON only.
