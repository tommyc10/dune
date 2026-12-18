# Clean up

This deletes things and nobody reviews it, so look before each one.

1. List what's there: `git worktree list`, `git branch --list 'dune/*'`, and the folders under `~/.dune/worktrees/<repo>/` and `~/.dune/notes/<repo>/`.
2. For each one, find out whether its merge request merged at the branch's last commit, and whether its folder has uncommitted or unpushed work.
3. Merged and clean goes: `git worktree remove <folder>`, or `git switch <base>` in the user's checkout, then the local branch and the notes folder.
4. Everything else stays. Show the user what's in it and ask. Never pass `--force` to `git worktree remove`.

**Reply:** what went, what stayed, and why.
