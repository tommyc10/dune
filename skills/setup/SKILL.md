---
name: setup
description: "Set dune up on this machine: gh or glab for the site, and permissions so runs don't prompt. Once per machine; repositories need no setup. Use for /dune:setup."
---

# Dune setup

`dune` means `node <dune>/bin/dune.mjs`, where `<dune>` is two folders above this skill's folder. Only setup uses this command; a run needs just git and your own tools. Setup writes only to `~/.dune/` and the host's settings, never into a repository.

1. `dune doctor`. Show what it found.
2. Site: if doctor says neither `gh` nor `glab` is logged in (and no MCP server covers the site), tell the user how to log in or which MCP server to add.
3. Permissions: `dune permissions`, and on the user's yes in Claude Code, `dune permissions --write`.
4. Optional, per repository: anything dune should do differently there (a base branch that isn't the default, another cap on helpers per commit, or, to let punch it work a queue, the label and who may add it) goes in the repository's own agent instructions (`AGENTS.md`, `CLAUDE.md` or `.github/copilot-instructions.md`).
5. Verification, per repository (recommended). If setup runs inside a repository and `dune doctor` says it has no verification skill, offer [verify-setup](../verify-setup/SKILL.md) now. Otherwise tell the user to run `/dune:verify-setup` once in each repository they'll use dune in.
6. Models, optional. `dune models` shows which model each role runs on (writers sonnet, reviewers opus, explainers opus on Claude Code unless the user changed it; Copilot runs on the session model until a role has a line). Offer to change them with AskUserQuestion, for the host this runs on: writers, reviewers, then explainers. On Claude Code the options are opus, sonnet, haiku, fable or session; write each with `dune models writers=<model>`. On Copilot, ask for the model id and tell the user to copy it from Copilot's model picker (or `session`); write each with `dune models --copilot writers=<id>`, which also writes the hidden agent files. The default is fine to accept, and effort can be added (`dune models reviewers=opus@high`).
7. `dune doctor` again, then tell the user to start with `/dune:run` from inside a repository.
