---
name: setup
description: "Set dune up on this machine: a model for each agent, gh or glab for the site, and permissions so runs don't prompt. Once per machine; repositories need no setup. Use for /dune:setup."
---

# Dune setup

`dune` means `node <dune>/bin/dune.mjs`, where `<dune>` is two folders above this skill's folder. Setup writes only to `~/.dune/` and the host's settings, never into a repository.

1. `dune doctor`. Show what it found.
2. Models: each agent has its own model per host. `dune models` shows them. Recommend a preset:
   - `lean`: cheap models where judgment matters less.
   - `balanced` (recommended): the pilot on a mid model, the mechanic on a different model family from the pilot where the host offers one.
   - `max`: the strongest models, and the mechanic on a different family.

   Apply with `dune models --preset=<name>`, and override one agent with `agent=model` after it, for example `dune models --preset=balanced mechanic=opus`. On Copilot this writes the `dune-<agent>` agent files with their models.
3. Site: the lead talks to GitLab, GitHub and the tracker with an MCP server, `glab` or `gh`. If doctor says neither is logged in, tell the user how to log in, or which MCP server to add.
4. Permissions: `dune permissions`, and on the user's yes in Claude Code, `dune permissions --write`.
5. Optional, per repository: `dune init --in-repo` moves its dune folder into `.dune/` so the team shares `config.json` and `lessons.md`. Mention `queue_label` and `queue_allow` in `config.json` if the user wants punch it to work a queue of labelled tickets.
6. `dune doctor` again, then tell the user to start with `/dune:run` from inside a repository.
