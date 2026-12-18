---
name: arena
description: "Have two or three helpers do the same task separately, pick the best result, and take the good parts of the others. Use for /dune:arena, \"arena this\", or when the first attempt at a design would lock in the wrong shape."
---

# Dune arena

1. **Frame.** Say what each helper produces: a design, or working code. Write three to six things you'll judge it on for this task. The helpers see the task and not the list.
2. **Send them out.** Two helpers, or three when there are more real directions, in one message and in the background. Each is a `dune:dune-agent` with the job **write**, the same task, and its own worktree that you make: `git worktree add --detach ~/.dune/worktrees/<repo>/arena-<n> <base>`, never inside the repository. Spawn one as a writer and one as a reviewer, as the way skill's Helpers section picks them from `~/.dune/models.md`, never `haiku`; a third gets the writer's model. Where the two roles run on the same model, give each a different direction to start from. Ask each for a short note on what it considered and rejected.
3. **Judge.** Give one `dune:dune-agent`, spawned as a reviewer (the way skill's Helpers section), the job **judge**: the results by label and your list. It scores each and picks a base. Meanwhile, read every result end to end and score it yourself. When you disagree, read both sets of reasons before you decide.
4. **Pick.** Choose the one the next developer could extend most easily. On a tie, the smaller one.
5. **Graft.** Go through the others once more and bring over the one or two things they did better, by hand, so the result still reads as one design. If they all agree, take that. If they're wildly different, fix the frame and run it again.
6. **Prove it** like any other work. Code goes on a `dune/<run>` branch, committed, as [the way skill](../way/SKILL.md#where-a-run-lives) says. Then remove the arena worktrees you made (`--force` is fine).

**Reply:** the base and why, what came from the others, what was rejected, where the judge disagreed, and the proof.
