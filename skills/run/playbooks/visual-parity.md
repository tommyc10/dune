# Visual parity

**You own "it looks exactly the same".** The baseline is the spec, and an image diff decides, not your eye.

1. Start the run. Take the baseline before any change: screenshots of every state of the component, by a script anyone can rerun. No baseline means no claim.
2. Leave the baseline and the script alone once they're set. If the baseline looks wrong, stop and ask.
3. Move one component at a time, through an agent with the job **write**. Shared pieces go first. After that, components can go in parallel, each in its own worktree.
4. Diff each one against its baseline. Any difference is a fail: find out which pixels and why, fix it, and run it again until it's zero.
5. [Open the merge request](open-an-mr.md), one per component or safe group.

**Reply:** what moved, the diff result for each, where the baseline is, and what's left.
