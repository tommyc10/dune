---
name: setup
description: "Set dune up on this machine: a model for each of the two helper files, gh or glab for the site, and permissions so runs don't prompt. Once per machine; repositories need no setup. Use for /dune:setup."
---

# Dune setup

`dune` means `node <dune>/bin/dune.mjs`, where `<dune>` is two folders above this skill's folder. Only setup uses this command; a run needs just git and your own tools. Setup writes only to `~/.dune/` and the host's settings, never into a repository.

1. `dune doctor`. Show what it found.
2. Models: dune's one helper comes in two files, **agent** (writes) and **verifier** (checks what someone else wrote), and each has its own model per host. `dune models` shows them. On Copilot, first get the plan's model list:
   1. `dune models`. If it lists the models this plan offers (it reads VS Code's model picker), go on to the preset.
   2. If not (the Copilot CLI, or VS Code connected to a remote machine), ask Copilot itself: call your subagent tool once with the model `dune-list-models` and a one-line task. No model has that name, so the call fails before anything runs, and the error lists the plan's models. Pass the whole error text: `dune models --from=- <<'EOF'`, then the text, then `EOF`.
   3. Only if that fails too, ask the user to paste the model picker's list (`/model` in the CLI), in any shape, and pass it the same way.

   Then recommend a preset:
   - `lean`: mid models for both.
   - `balanced` (recommended): agent on a mid model, verifier on a different model family from the agent where the host offers one.
   - `max`: the strongest models, and the verifier on a different family.

   Apply with `dune models --preset=<name>`, and override one slot with `slot=model` after it, for example `dune models --preset=balanced verifier=opus`. On Copilot this writes the `dune-<slot>` agent files with their models, and `dune models` warns about anything below. Tell the user what to change:
   - A model not on the plan's list runs on the session's model instead.
   - A model that costs more than the session model is refused as a subagent in VS Code's chat until the session runs on one that costs at least as much.
   - The session's model must not be Auto. With Auto, every helper runs on the session's model and the verifier loses its other model family. Pick a model with `/model`.
   - In VS Code, chat must use the Copilot harness. The old Local harness only lets a subagent start its own (an owner starting a writing agent) with `chat.subagents.allowInvocationsFromSubagents` on.
   - After `dune models`, restart the Copilot CLI or VS Code chat so they load the new agent files.
3. Site: the lead talks to GitLab, GitHub and the tracker with an MCP server, `glab` or `gh`. If doctor says neither is logged in, tell the user how to log in, or which MCP server to add.
4. Permissions: `dune permissions`, and on the user's yes in Claude Code, `dune permissions --write`.
5. Optional, per repository: anything dune should do differently there goes in the repository's own agent instructions (`AGENTS.md`, `CLAUDE.md` or `.github/copilot-instructions.md`), which the team already shares: a base branch that isn't the default, another cap on verifiers per commit, or, to let punch it work a queue, the label and who may add it.
6. Verification, per repository (recommended). Agents prove work far better when they know how to start and drive the app. If setup runs inside a repository and `dune doctor` says it has no verification skill, offer to run [verify-setup](../verify-setup/SKILL.md) now. Otherwise tell the user to run `/dune:verify-setup` once in each repository they'll use dune in. It saves a project skill in the repository, which the team shares through a merge request.
7. `dune doctor` again, then tell the user to start with `/dune:run` from inside a repository.
